import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getSettings = async (req: Request, res: Response) => {
  const userId = (req as any).userId;

  try {
    let settings = await prisma.userSettings.findUnique({
      where: { userId }
    });

    if (!settings) {
      settings = await prisma.userSettings.create({
        data: { userId }
      });
    }

    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
};

export const updateSettings = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const updates = req.body;

  try {
    const oldSettings = await prisma.userSettings.findUnique({ where: { userId } });
    
    const settings = await prisma.userSettings.update({
      where: { userId },
      data: updates
    });

    // If aiSummaries was just turned on, retroactively generate summaries for all currently important emails
    if (updates.aiSummaries === true && oldSettings?.aiSummaries !== true) {
      // Find all important emails for this user
      const importantEmails = await prisma.email.findMany({
        where: {
          gmailAccount: { userId },
          isImportant: true,
          // We only want emails that don't have a summary yet
          summary: { is: null }
        },
        include: { summary: true } // Need this to check if summary is null
      });

      // Import the mock generator
      const { generateMockSummary } = require('./summaries');
      
      for (const email of importantEmails) {
        if (!email.summary) {
          const summaryText = generateMockSummary(email, settings.summaryLength || 'medium');
          await prisma.emailSummary.create({
            data: {
              emailId: email.id,
              summary: summaryText,
              actionItems: JSON.stringify(["Sender update", "Review data", "Action required"])
            }
          });
        }
      }
    }

    res.json(settings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};
