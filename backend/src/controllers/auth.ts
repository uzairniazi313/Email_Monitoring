import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-demo';
const FRONTEND_URL = process.env.PUBLIC_APP_URL || 'http://localhost:5173';

// Google OAuth setup (lazy initialize to ensure env vars are loaded)
const getOAuthClient = () => {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'http://localhost:5000/api/auth/google/callback'
  );
};

// Starts the Google Login/Signup flow for the MailMind AI App itself
export const startGoogleAuth = (req: Request, res: Response) => {
  const state = crypto.randomBytes(16).toString('hex');
  const oauth2Client = getOAuthClient();
  
  const authorizeUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
    state,
    prompt: 'consent',
    redirect_uri: 'http://localhost:5000/api/auth/google/callback'
  });
  
  res.redirect(authorizeUrl);
};

// Handles the callback from Google
export const googleAuthCallback = async (req: Request, res: Response) => {
  const { code, state, error } = req.query;
  const oauth2Client = getOAuthClient();
  
  if (error) {
    return res.status(400).redirect(`${FRONTEND_URL}/login?error=oauth_rejected`);
  }
  
  if (!code || typeof code !== 'string') {
    return res.status(400).redirect(`${FRONTEND_URL}/login?error=invalid_request`);
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    
    // Get user profile information
    const { data: ticket } = await oauth2Client.request({
      url: 'https://www.googleapis.com/oauth2/v2/userinfo',
    });
    
    const googleUser = ticket as { id: string, email: string, name: string, picture: string };
    
    // Find or create user
    let user = await prisma.user.findUnique({ where: { email: googleUser.email } });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: googleUser.email,
          name: googleUser.name,
          avatar: googleUser.picture,
          settings: {
            create: {} // create default settings
          }
        }
      });
    }

    // Create session token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '365d' });
    
    // Create session in DB
    await prisma.session.create({
      data: {
        userId: user.id,
        token: token,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
      }
    });

    // Redirect to frontend with token
    res.redirect(`${FRONTEND_URL}/dashboard?token=${token}`);
    
  } catch (err) {
    console.error('Google Auth Error:', err);
    res.redirect(`${FRONTEND_URL}/login?error=server_error`);
  }
};

export const getMe = async (req: Request, res: Response) => {
  // Authentication middleware will attach userId to req
  const userId = (req as any).userId;
  
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { settings: true }
    });
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
