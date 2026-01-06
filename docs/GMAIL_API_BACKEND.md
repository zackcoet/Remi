# Gmail Import Backend API Specification

This document defines the backend API contract for Gmail import functionality.

## Overview

The backend handles Gmail OAuth 2.0 authentication and email fetching. The client never directly accesses Gmail API - all operations go through the backend.

## Security Requirements

- **OAuth tokens must be stored securely** (encrypted, not in plain text)
- **Tokens should be scoped to user sessions** (not stored permanently unless user opts in)
- **CSRF protection** via OAuth state parameter
- **Minimal scopes**: Only `https://www.googleapis.com/auth/gmail.readonly`

## API Endpoints

### 1. Initiate OAuth Flow

**POST** `/api/gmail/auth`

**Request Body:**
```json
{
  "senderEmail": "example@gmail.com"
}
```

**Response:**
```json
{
  "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?...",
  "state": "random-csrf-token-here"
}
```

**Implementation Notes:**
- Generate OAuth state token for CSRF protection
- Store state in session/cache with expiration (5 minutes)
- Build Google OAuth URL with:
  - `client_id`: Your Google OAuth client ID
  - `redirect_uri`: Your backend callback URL
  - `response_type`: "code"
  - `scope`: "https://www.googleapis.com/auth/gmail.readonly"
  - `state`: Generated CSRF token
  - `access_type`: "offline" (for refresh token)
  - `prompt`: "consent" (to ensure refresh token is returned)

### 2. OAuth Callback Handler

**GET** `/api/gmail/auth/callback?code={auth_code}&state={state}`

**Implementation Notes:**
- Validate state token matches stored value
- Exchange authorization code for access token + refresh token
- Store tokens securely (encrypted) associated with:
  - User session ID
  - Sender email filter
- Return success response to client
- Update auth status endpoint with fetched emails

### 3. Check Authentication Status

**GET** `/api/gmail/auth/status?state={state}`

**Response (Pending):**
```json
{
  "status": "pending"
}
```

**Response (Completed):**
```json
{
  "status": "completed",
  "emails": [
    {
      "id": "gmail-message-id-123",
      "subject": "Email Subject",
      "sender": "sender@example.com",
      "receivedAt": "2025-01-15T10:30:00Z",
      "snippet": "Email preview text...",
      "messageId": "RFC822-Message-ID"
    }
  ]
}
```

**Response (Error):**
```json
{
  "status": "error",
  "error": "Authentication failed or user denied access"
}
```

**Implementation Notes:**
- Polled by client every 1 second (max 30 attempts)
- After OAuth callback, fetch emails and update status
- Store emails temporarily (5 minutes) associated with state
- Clear state after completion or timeout

### 4. Fetch Emails (Alternative Direct Endpoint)

**POST** `/api/gmail/fetch`

**Headers:**
```
Authorization: Bearer {oauth_access_token}
```

**Request Body:**
```json
{
  "senderEmail": "example@gmail.com",
  "maxResults": 50,
  "daysBack": 90
}
```

**Response:**
```json
{
  "emails": [
    {
      "id": "gmail-message-id-123",
      "subject": "Email Subject",
      "sender": "sender@example.com",
      "receivedAt": "2025-01-15T10:30:00Z",
      "snippet": "Email preview text...",
      "messageId": "RFC822-Message-ID"
    }
  ]
}
```

## Gmail API Query

**Query String:**
```
q=from:{senderEmail}
```

**Example:**
```
q=from:example@gmail.com
```

**Additional Filters (Optional):**
- Date range: `after:{timestamp}` and `before:{timestamp}`
- Limit results: `maxResults=50`

**Gmail API Endpoint:**
```
GET https://www.googleapis.com/gmail/v1/users/me/messages?q=from:{senderEmail}&maxResults=50
```

## Email Normalization

For each Gmail message:

1. **Fetch full message** using message ID:
   ```
   GET https://www.googleapis.com/gmail/v1/users/me/messages/{messageId}?format=metadata
   ```

2. **Extract fields:**
   - `id`: Gmail message ID (from `id` field)
   - `subject`: From headers `Subject` (or "(No Subject)")
   - `sender`: From headers `From` (extract email address)
   - `receivedAt`: From headers `Date` (parse to ISO 8601)
   - `snippet`: From message `snippet` field
   - `messageId`: From headers `Message-ID` (RFC 822)

3. **Filter by date:**
   - Only include emails from last 90 days (configurable)
   - Skip emails older than cutoff date

## Deduplication

- Use Gmail message ID (`id` field) for deduplication
- Backend should track imported message IDs per user
- Return only emails not previously imported

## Error Handling

**Common Errors:**
- `401 Unauthorized`: Token expired, refresh and retry
- `403 Forbidden`: User denied access or insufficient permissions
- `429 Too Many Requests`: Rate limit exceeded, implement backoff
- `500 Internal Server Error`: Gmail API error, log and return error

**Error Response Format:**
```json
{
  "status": "error",
  "error": "Human-readable error message"
}
```

## Rate Limiting

- Gmail API quota: 1,000,000 quota units per day
- List messages: 5 quota units per request
- Get message: 5 quota units per request
- Implement exponential backoff for rate limit errors

## Token Management

**Access Token:**
- Short-lived (typically 1 hour)
- Refresh when expired

**Refresh Token:**
- Long-lived (until revoked)
- Store securely (encrypted)
- Use to obtain new access tokens

**Token Storage:**
- Encrypt tokens at rest
- Associate with user session
- Clear tokens on logout or after 30 days of inactivity

## Environment Variables

```env
GOOGLE_CLIENT_ID=your-oauth-client-id
GOOGLE_CLIENT_SECRET=your-oauth-client-secret
GMAIL_REDIRECT_URI=https://your-backend.com/api/gmail/auth/callback
GMAIL_IMPORT_DAYS_BACK=90
GMAIL_MAX_RESULTS=50
```

## Example Implementation (Node.js/Express)

```typescript
import { google } from 'googleapis';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GMAIL_REDIRECT_URI
);

// Generate OAuth URL
app.post('/api/gmail/auth', (req, res) => {
  const { senderEmail } = req.body;
  const state = generateCSRFToken();
  
  // Store state in session
  req.session.gmailState = state;
  req.session.senderEmail = senderEmail;
  
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/gmail.readonly'],
    state: state,
    prompt: 'consent',
  });
  
  res.json({ authUrl, state });
});

// OAuth callback
app.get('/api/gmail/auth/callback', async (req, res) => {
  const { code, state } = req.query;
  
  // Validate state
  if (state !== req.session.gmailState) {
    return res.status(400).json({ status: 'error', error: 'Invalid state' });
  }
  
  // Exchange code for tokens
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  
  // Fetch emails
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
  const senderEmail = req.session.senderEmail;
  
  const messages = await gmail.users.messages.list({
    userId: 'me',
    q: `from:${senderEmail}`,
    maxResults: 50,
  });
  
  // Normalize and return emails
  const emails = await normalizeEmails(messages.data.messages || []);
  
  // Store in session for status endpoint
  req.session.gmailEmails = emails;
  req.session.gmailStatus = 'completed';
  
  res.redirect('remi://gmail-auth-success?state=' + state);
});

// Status check
app.get('/api/gmail/auth/status', (req, res) => {
  const { state } = req.query;
  
  if (req.session.gmailState !== state) {
    return res.status(400).json({ status: 'error', error: 'Invalid state' });
  }
  
  if (req.session.gmailStatus === 'completed') {
    res.json({
      status: 'completed',
      emails: req.session.gmailEmails,
    });
  } else {
    res.json({ status: 'pending' });
  }
});
```

## Testing

**Test Scenarios:**
1. User enters valid sender email → OAuth flow initiates
2. User completes OAuth → Emails fetched and returned
3. User denies OAuth → Error status returned
4. Invalid sender email → Validation error
5. No emails found → Empty array returned
6. Rate limit exceeded → Error with retry suggestion

## Notes

- Backend should handle token refresh automatically
- Consider implementing webhook for real-time status updates (optional)
- Log all Gmail API calls for debugging
- Monitor quota usage to prevent exceeding limits

