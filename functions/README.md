# Firebase Functions for Gmail Import

This directory contains Firebase Cloud Functions for handling Gmail OAuth and email fetching.

## Setup

1. **Install dependencies:**
   ```bash
   cd functions
   npm install
   ```

2. **Configure Firebase Functions:**
   ```bash
   firebase functions:config:set gmail.client_id="YOUR_GOOGLE_CLIENT_ID"
   firebase functions:config:set gmail.client_secret="YOUR_GOOGLE_CLIENT_SECRET"
   firebase functions:config:set gmail.redirect_uri="https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net/authGmailCallback"
   ```

   Or use environment variables:
   ```bash
   export GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID"
   export GOOGLE_CLIENT_SECRET="YOUR_GOOGLE_CLIENT_SECRET"
   export GMAIL_REDIRECT_URI="https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net/authGmailCallback"
   ```

3. **Build TypeScript:**
   ```bash
   npm run build
   ```

4. **Deploy functions:**
   ```bash
   npm run deploy
   ```

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials (Web application)
5. Add authorized redirect URI:
   - `https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net/authGmailCallback`
6. Copy Client ID and Client Secret to Firebase Functions config

## Functions

### `authGmail`
Initiates Gmail OAuth flow. Returns OAuth URL for user to authorize.

**Endpoint:** `GET /authGmail`

**Headers:**
- `Authorization: Bearer {firebase_id_token}`

**Response:**
```json
{
  "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?...",
  "state": "csrf-token"
}
```

### `authGmailCallback`
Handles OAuth callback from Google. Exchanges code for tokens and stores them.

**Endpoint:** `GET /authGmailCallback?code={auth_code}&state={state}`

**Redirects to:** `remi://gmail-auth-success?state={state}`

### `importGmail`
Fetches emails from Gmail API filtered by sender.

**Endpoint:** `POST /importGmail`

**Headers:**
- `Authorization: Bearer {firebase_id_token}`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "senderEmail": "example@gmail.com"
}
```

**Response:**
```json
{
  "emails": [
    {
      "id": "gmail-message-id",
      "subject": "Email Subject",
      "sender": "sender@example.com",
      "receivedAt": 1705320000,
      "snippet": "Email preview...",
      "source": "gmail_import"
    }
  ]
}
```

### `markGmailImported`
Marks emails as imported for deduplication.

**Endpoint:** `POST /markGmailImported`

**Headers:**
- `Authorization: Bearer {firebase_id_token}`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "messageIds": ["id1", "id2"],
  "senderEmail": "example@gmail.com"
}
```

## Security

- OAuth tokens stored in Firestore (encrypted at rest)
- Tokens associated with user ID
- CSRF protection via OAuth state parameter
- Minimal scopes: `gmail.readonly` only
- User authentication required for all endpoints

## Testing

```bash
# Test locally
npm run serve

# Test deployed functions
curl -X GET "https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net/authGmail" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN"
```

## Troubleshooting

- **401 Unauthorized:** Check Firebase ID token is valid
- **403 Forbidden:** User denied Gmail access or insufficient permissions
- **429 Too Many Requests:** Gmail API rate limit exceeded
- **Token expired:** Function automatically refreshes tokens

