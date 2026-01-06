/**
 * Firebase Cloud Functions for Gmail Import
 * 
 * Handles Gmail OAuth 2.0 and email fetching server-side
 * Client never directly accesses Gmail API
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { google } from 'googleapis';
import * as cors from 'cors';

// Initialize Firebase Admin
admin.initializeApp();

// CORS configuration
const corsHandler = cors({ origin: true });

// Google OAuth 2.0 Configuration
const GOOGLE_CLIENT_ID = functions.config().gmail?.client_id || process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = functions.config().gmail?.client_secret || process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = functions.config().gmail?.redirect_uri || process.env.GMAIL_REDIRECT_URI;

// Gmail API Configuration
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const GMAIL_IMPORT_DAYS_BACK = 90;
const GMAIL_MAX_RESULTS = 50;

/**
 * OAuth 2.0 Client
 */
const oauth2Client = new google.auth.OAuth2(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  REDIRECT_URI
);

/**
 * Interface for normalized email data
 */
interface NormalizedEmail {
  id: string; // Gmail message ID
  subject: string;
  sender: string;
  receivedAt: number; // Unix timestamp
  snippet: string;
  source: 'gmail_import';
}

/**
 * GET /auth/gmail
 * Initiates Gmail OAuth flow
 * Redirects user to Google OAuth consent screen
 */
export const authGmail = functions.https.onRequest((req, res) => {
  return corsHandler(req, res, async () => {
    try {
      // Verify user is authenticated
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const idToken = authHeader.split('Bearer ')[1];
      let decodedToken;
      try {
        decodedToken = await admin.auth().verifyIdToken(idToken);
      } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      const userId = decodedToken.uid;

      // Generate OAuth state (CSRF protection)
      const state = `${userId}-${Date.now()}-${Math.random().toString(36).substring(7)}`;

      // Store state in Firestore (expires in 10 minutes)
      await admin.firestore().collection('gmail_oauth_states').doc(state).set({
        userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000)),
      });

      // Generate OAuth URL
      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: [GMAIL_SCOPE],
        state: state,
        prompt: 'consent', // Force consent screen to get refresh token
      });

      console.log(`📧 Gmail OAuth initiated for user: ${userId}`);

      // Return OAuth URL to client
      res.json({
        authUrl,
        state,
      });
    } catch (error) {
      console.error('❌ Error initiating Gmail OAuth:', error);
      res.status(500).json({ error: 'Failed to initiate OAuth flow' });
    }
  });
});

/**
 * GET /auth/gmail/callback
 * Handles OAuth callback from Google
 * Exchanges authorization code for tokens
 */
export const authGmailCallback = functions.https.onRequest((req, res) => {
  return corsHandler(req, res, async () => {
    try {
      const { code, state } = req.query;

      if (!code || !state) {
        return res.status(400).json({ error: 'Missing code or state' });
      }

      // Verify state
      const stateDoc = await admin.firestore().collection('gmail_oauth_states').doc(state as string).get();
      
      if (!stateDoc.exists) {
        return res.status(400).json({ error: 'Invalid state' });
      }

      const stateData = stateDoc.data();
      const userId = stateData?.userId;

      // Check expiration
      const expiresAt = stateData?.expiresAt?.toDate();
      if (expiresAt && expiresAt < new Date()) {
        await stateDoc.ref.delete();
        return res.status(400).json({ error: 'State expired' });
      }

      // Exchange code for tokens
      const { tokens } = await oauth2Client.getToken(code as string);
      oauth2Client.setCredentials(tokens);

      console.log(`✅ Gmail OAuth tokens received for user: ${userId}`);

      // Store tokens securely in Firestore (encrypted at rest)
      // Associate with user ID
      await admin.firestore().collection('gmail_tokens').doc(userId).set({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiryDate: tokens.expiry_date,
        scope: tokens.scope,
        tokenType: tokens.token_type,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });

      // Clean up state document
      await stateDoc.ref.delete();

      // Redirect back to app (deep link)
      // In production, use your app's deep link scheme
      const redirectUrl = `remi://gmail-auth-success?state=${state}`;
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('❌ Error in Gmail OAuth callback:', error);
      res.status(500).json({ error: 'OAuth callback failed' });
    }
  });
});

/**
 * POST /gmail/import
 * Fetches emails from Gmail API filtered by sender
 * Returns normalized email list
 */
export const importGmail = functions.https.onRequest((req, res) => {
  return corsHandler(req, res, async () => {
    try {
      // Verify user is authenticated
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const idToken = authHeader.split('Bearer ')[1];
      let decodedToken;
      try {
        decodedToken = await admin.auth().verifyIdToken(idToken);
      } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      const userId = decodedToken.uid;

      // Get request body
      const { senderEmail } = req.body;

      if (!senderEmail || typeof senderEmail !== 'string') {
        return res.status(400).json({ error: 'senderEmail is required' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(senderEmail)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }

      console.log(`📧 Fetching Gmail emails for user ${userId}, sender: ${senderEmail}`);

      // Get stored tokens
      const tokenDoc = await admin.firestore().collection('gmail_tokens').doc(userId).get();
      
      if (!tokenDoc.exists) {
        return res.status(401).json({ error: 'Gmail not connected. Please connect Gmail first.' });
      }

      const tokenData = tokenDoc.data();
      if (!tokenData?.accessToken || !tokenData?.refreshToken) {
        return res.status(401).json({ error: 'Gmail tokens not found. Please reconnect Gmail.' });
      }

      // Set OAuth credentials
      oauth2Client.setCredentials({
        access_token: tokenData.accessToken,
        refresh_token: tokenData.refreshToken,
        expiry_date: tokenData.expiryDate,
      });

      // Refresh token if expired
      if (tokenData.expiryDate && tokenData.expiryDate < Date.now()) {
        console.log('🔄 Refreshing Gmail access token');
        const { credentials } = await oauth2Client.refreshAccessToken();
        
        // Update stored tokens
        await tokenDoc.ref.update({
          accessToken: credentials.access_token,
          expiryDate: credentials.expiry_date,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        oauth2Client.setCredentials(credentials);
      }

      // Initialize Gmail API
      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

      // Calculate date range (last 90 days)
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - GMAIL_IMPORT_DAYS_BACK);
      const cutoffTimestamp = Math.floor(cutoffDate.getTime() / 1000);

      // Query Gmail API with sender filter
      const query = `from:${senderEmail} after:${cutoffTimestamp}`;
      
      console.log(`🔍 Gmail query: ${query}`);

      const messagesResponse = await gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: GMAIL_MAX_RESULTS,
      });

      const messages = messagesResponse.data.messages || [];

      if (messages.length === 0) {
        console.log(`📭 No emails found from ${senderEmail}`);
        return res.json({ emails: [] });
      }

      console.log(`📬 Found ${messages.length} emails from ${senderEmail}`);

      // Get already imported message IDs (deduplication)
      const importedMessagesSnapshot = await admin.firestore()
        .collection('gmail_imports')
        .where('userId', '==', userId)
        .where('senderEmail', '==', senderEmail)
        .get();

      const importedMessageIds = new Set(
        importedMessagesSnapshot.docs.map(doc => doc.data().gmailMessageId)
      );

      // Fetch full message details and normalize
      const normalizedEmails: NormalizedEmail[] = [];

      for (const message of messages) {
        const messageId = message.id!;

        // Skip if already imported
        if (importedMessageIds.has(messageId)) {
          console.log(`⏭️ Skipping already imported message: ${messageId}`);
          continue;
        }

        try {
          // Fetch message metadata
          const messageResponse = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'metadata',
            metadataHeaders: ['Subject', 'From', 'Date', 'Message-ID'],
          });

          const messageData = messageResponse.data;
          const headers = messageData.payload?.headers || [];

          // Extract headers
          const subject = headers.find(h => h.name === 'Subject')?.value || '(No Subject)';
          const from = headers.find(h => h.name === 'From')?.value || '';
          const dateHeader = headers.find(h => h.name === 'Date')?.value;
          const messageIdHeader = headers.find(h => h.name === 'Message-ID')?.value || '';

          // Extract email address from "From" field
          const senderMatch = from.match(/<(.+)>/);
          const sender = senderMatch ? senderMatch[1] : from.split(' ')[0];

          // Parse date
          const receivedAt = messageData.internalDate 
            ? parseInt(messageData.internalDate, 10) 
            : dateHeader 
              ? new Date(dateHeader).getTime() 
              : Date.now();

          // Get snippet
          const snippet = messageData.snippet || '';

          // Normalize email
          normalizedEmails.push({
            id: messageId,
            subject: subject.trim(),
            sender: sender.trim(),
            receivedAt: Math.floor(receivedAt / 1000), // Convert to seconds
            snippet: snippet.trim(),
            source: 'gmail_import',
          });
        } catch (error) {
          console.error(`❌ Error fetching message ${messageId}:`, error);
          // Continue with next message
        }
      }

      // Sort by date (newest first)
      normalizedEmails.sort((a, b) => b.receivedAt - a.receivedAt);

      console.log(`✅ Returning ${normalizedEmails.length} normalized emails`);

      res.json({
        emails: normalizedEmails,
      });
    } catch (error: any) {
      console.error('❌ Error importing Gmail:', error);

      // Handle specific Gmail API errors
      if (error.code === 401) {
        return res.status(401).json({ error: 'Gmail authentication expired. Please reconnect Gmail.' });
      }
      if (error.code === 403) {
        return res.status(403).json({ error: 'Gmail access denied. Please check permissions.' });
      }
      if (error.code === 429) {
        return res.status(429).json({ error: 'Gmail API rate limit exceeded. Please try again later.' });
      }

      res.status(500).json({ error: 'Failed to import Gmail emails' });
    }
  });
});

/**
 * POST /gmail/mark-imported
 * Marks emails as imported (for deduplication)
 */
export const markGmailImported = functions.https.onRequest((req, res) => {
  return corsHandler(req, res, async () => {
    try {
      // Verify user is authenticated
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const idToken = authHeader.split('Bearer ')[1];
      let decodedToken;
      try {
        decodedToken = await admin.auth().verifyIdToken(idToken);
      } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      const userId = decodedToken.uid;

      // Get request body
      const { messageIds, senderEmail } = req.body;

      if (!Array.isArray(messageIds) || messageIds.length === 0) {
        return res.status(400).json({ error: 'messageIds array is required' });
      }

      if (!senderEmail || typeof senderEmail !== 'string') {
        return res.status(400).json({ error: 'senderEmail is required' });
      }

      // Mark messages as imported
      const batch = admin.firestore().batch();

      for (const messageId of messageIds) {
        const importDocRef = admin.firestore()
          .collection('gmail_imports')
          .doc(`${userId}-${messageId}`);

        batch.set(importDocRef, {
          userId,
          gmailMessageId: messageId,
          senderEmail,
          importedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();

      console.log(`✅ Marked ${messageIds.length} emails as imported for user ${userId}`);

      res.json({ success: true, count: messageIds.length });
    } catch (error) {
      console.error('❌ Error marking emails as imported:', error);
      res.status(500).json({ error: 'Failed to mark emails as imported' });
    }
  });
});

