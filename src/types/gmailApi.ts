/**
 * Gmail API Backend Contract
 * 
 * These interfaces define the contract between the client and backend
 * for Gmail import functionality.
 */

/**
 * Request to initiate Gmail OAuth flow
 */
export interface GmailAuthRequest {
  senderEmail: string;
}

/**
 * Response containing OAuth URL and state
 */
export interface GmailAuthResponse {
  authUrl: string;
  state: string; // OAuth state for CSRF protection
}

/**
 * OAuth status check request
 */
export interface GmailAuthStatusRequest {
  state: string;
}

/**
 * OAuth status response
 */
export interface GmailAuthStatusResponse {
  status: 'pending' | 'completed' | 'error';
  error?: string;
  emails?: GmailEmailData[];
}

/**
 * Normalized email data from Gmail API
 */
export interface GmailEmailData {
  id: string; // Gmail message ID
  subject: string;
  sender: string;
  receivedAt: string; // ISO 8601 date string
  snippet: string;
  messageId?: string; // RFC 822 message ID
}

/**
 * Gmail API query parameters
 */
export interface GmailQueryParams {
  senderEmail: string;
  maxResults?: number; // Default: 50
  daysBack?: number; // Default: 90
}

/**
 * Backend API endpoints:
 * 
 * POST /api/gmail/auth
 *   Body: GmailAuthRequest
 *   Response: GmailAuthResponse
 * 
 * GET /api/gmail/auth/status?state={state}
 *   Response: GmailAuthStatusResponse
 * 
 * POST /api/gmail/fetch
 *   Body: GmailQueryParams
 *   Headers: { Authorization: "Bearer {oauth_token}" }
 *   Response: { emails: GmailEmailData[] }
 */

