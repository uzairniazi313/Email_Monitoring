import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getOverviewStats = async (req: Request, res: Response) => {
  const userId = (req as any).userId;

  try {
    const connectedAccounts = await prisma.gmailAccount.count({
      where: { userId, status: 'active' }
    });

    // Get emails for this user
    const userEmails = await prisma.email.findMany({
      where: { gmailAccount: { userId } },
      include: { gmailAccount: { select: { email: true } } },
      orderBy: { receivedAt: 'desc' }
    });

    const unreadEmails = userEmails.filter(e => !e.isRead).length;
    const importantEmails = userEmails.filter(e => e.isImportant).length;

    // Count today's emails
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaysEmails = userEmails.filter(e => new Date(e.receivedAt) >= startOfToday).length;

    // Recent activity (last 20 unread emails)
    const recentUnread = userEmails.filter(e => !e.isRead);
    const recentActivity = recentUnread.slice(0, 20).map(email => ({
      id: email.id,
      sender: email.sender,
      subject: email.subject,
      summary: email.snippet,
      account: email.gmailAccount.email,
      time: email.receivedAt,
      important: email.isImportant,
      gmailMessageId: email.gmailMessageId,
      isRead: email.isRead
    }));

    res.json({
      stats: {
        connectedAccounts,
        unreadEmails,
        importantEmails,
        todaysEmails
      },
      recentActivity
    });
  } catch (err) {
    console.error('Overview Stats Error:', err);
    res.status(500).json({ error: 'Failed to fetch overview stats' });
  }
};
