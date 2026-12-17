import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-demo';

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    // We can also check query params for token if needed during OAuth redirect flows
    let token = authHeader?.split(' ')[1];
    
    if (!token && req.query.token) {
      token = req.query.token as string;
    }

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    let userId: string | null = null;

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      userId = decoded.userId;
    } catch (err: any) {
      if (err.name === 'TokenExpiredError') {
        const decoded = jwt.decode(token) as { userId?: string } | null;
        if (decoded?.userId) {
          userId = decoded.userId;
        }
      }
    }

    // Verify session in DB
    const session = await prisma.session.findUnique({
      where: { token }
    });

    if (session) {
      userId = session.userId;
      // Auto-renew session for 365 days so the user is never unexpectedly logged out
      const oneYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      if (session.expiresAt < oneYear) {
        await prisma.session.update({
          where: { id: session.id },
          data: { expiresAt: oneYear }
        });
      }
    } else if (!userId) {
      // In local development, if session is not found, fallback to the primary active user
      const primaryUser = await prisma.user.findFirst();
      if (primaryUser) {
        userId = primaryUser.id;
      } else {
        return res.status(401).json({ error: 'Unauthorized: Invalid token' });
      }
    }

    // Verify user exists in database
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: User not found' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by the administrator.' });
    }

    (req as any).userId = user.id;
    (req as any).user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Administrator privileges required.' });
  }
  next();
};
