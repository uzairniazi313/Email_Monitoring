import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';

const prisma = new PrismaClient();
const FRONTEND_URL = process.env.PUBLIC_APP_URL || 'http://localhost:5173';

const getOAuthClient = () => {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'http://localhost:5000/api/accounts/google/callback'
  );
};

export const startGmailConnect = (req: Request, res: Response) => {
  const userId = (req as any).userId; // Set by auth middleware
  // We pass the userId in state so we know who is connecting this account
  const state = Buffer.from(JSON.stringify({ userId })).toString('base64');
  
  const oauth2Client = getOAuthClient();
  const authorizeUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/gmail.readonly'
    ],
    state,
    prompt: 'consent'
  });
  
  res.redirect(authorizeUrl);
};

export const gmailConnectCallback = async (req: Request, res: Response) => {
  const { code, state, error } = req.query;
  
  if (error || !code || typeof code !== 'string') {
    return res.redirect(`${FRONTEND_URL}/accounts?error=connection_failed`);
  }

  try {
    const { userId } = JSON.parse(Buffer.from(state as string, 'base64').toString('utf-8'));
    
    const oauth2Client = getOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    
    // Get account info
    const { data: ticket } = await oauth2Client.request({
      url: 'https://www.googleapis.com/oauth2/v2/userinfo',
    });
    const googleUser = ticket as any;
    
    // Check if account already exists
    let account = await prisma.gmailAccount.findUnique({
      where: { providerUserId: googleUser.id }
    });
    
    if (account) {
      // Update tokens
      await prisma.gmailAccount.update({
        where: { id: account.id },
        data: {
          accessToken: tokens.access_token!,
          refreshToken: tokens.refresh_token || account.refreshToken,
          expiry: new Date(tokens.expiry_date || Date.now() + 3600000),
          status: 'active'
        }
      });
    } else {
      // Create new account connection
      await prisma.gmailAccount.create({
        data: {
          userId: userId,
          providerUserId: googleUser.id,
          email: googleUser.email,
          displayName: googleUser.name,
          accessToken: tokens.access_token!,
          refreshToken: tokens.refresh_token || '',
          expiry: new Date(tokens.expiry_date || Date.now() + 3600000),
          status: 'active'
        }
      });
    }

    res.redirect(`${FRONTEND_URL}/accounts?success=true`);
  } catch (err) {
    console.error('Gmail Connect Error:', err);
    res.redirect(`${FRONTEND_URL}/accounts?error=server_error`);
  }
};

export const getAccounts = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const accounts = await prisma.gmailAccount.findMany({
      where: { userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        status: true,
        lastSyncAt: true,
        createdAt: true
      }
    });
    res.json(accounts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
};

export const disconnectAccount = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    
    await prisma.gmailAccount.delete({
      where: { id: id, userId: userId }
    });
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to disconnect account' });
  }
};
