import { Router } from 'express';
import { startGoogleAuth, googleAuthCallback, getMe } from '../controllers/auth';
import { requireAuth } from '../middlewares/auth';

const router = Router();

import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-demo';

router.get('/google/start', startGoogleAuth);
router.get('/google/callback', googleAuthCallback);

// Auto session recovery / check
router.get('/session', async (req, res) => {
  try {
    const user = await prisma.user.findFirst({
      include: { gmailAccounts: true }
    });
    if (!user) {
      return res.status(404).json({ error: 'No user registered yet' });
    }
    let session = await prisma.session.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });
    if (!session) {
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '365d' });
      session = await prisma.session.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        }
      });
    }
    res.json({ token: session.token, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve session' });
  }
});

router.get('/me', requireAuth, getMe);

export default router;
