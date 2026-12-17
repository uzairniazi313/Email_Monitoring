import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { generateGeminiSummary, generateMockSummary, determineActionItems } from './summaries';

const prisma = new PrismaClient();

const getOAuthClient = (accessToken: string, refreshToken: string) => {
  const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  client.setCredentials({ access_token: accessToken, refresh_token: refreshToken });
  return client;
};

const activeSyncs = new Set<string>();

export const syncEmails = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  
  if (activeSyncs.has(userId)) {
    return res.json({ success: true, syncedCount: 0, newEmails: [], message: 'Sync already in progress' });
  }

  activeSyncs.add(userId);

  try {
    const accounts = await prisma.gmailAccount.findMany({ where: { userId, status: 'active' } });
    if (accounts.length === 0) {
      activeSyncs.delete(userId);
      return res.status(400).json({ error: 'No connected Gmail accounts.' });
    }

    const settings = await prisma.userSettings.findUnique({ where: { userId } });
    const autoSummarize = settings?.aiSummaries || false;
    const summaryLength = settings?.summaryLength || 'medium';

    let syncedCount = 0;
    const newEmailsToNotify: any[] = [];

    for (const account of accounts) {
      const auth = getOAuthClient(account.accessToken, account.refreshToken);
      auth.on('tokens', async (newTokens) => {
        try {
          await prisma.gmailAccount.update({
            where: { id: account.id },
            data: {
              accessToken: newTokens.access_token || account.accessToken,
              refreshToken: newTokens.refresh_token || account.refreshToken,
            }
          });
        } catch (e) {
          console.error('Failed to update refreshed tokens:', e);
        }
      });
      const gmail = google.gmail({ version: 'v1', auth });

      let pageToken: string | undefined = undefined;
      let hasMore = true;
      let pagesFetched = 0;

      while (hasMore && pagesFetched < 10) { // Max 5000 emails per sync to prevent timeout
        pagesFetched++;
        const response = await gmail.users.messages.list({
          userId: 'me',
          maxResults: 100,
          q: 'in:inbox',
          pageToken: pageToken
        });

        const messages = response.data.messages || [];
        
        for (const msg of messages) {
          if (!msg.id) continue;
          
          const exists = await prisma.email.findFirst({ 
            where: { 
              gmailMessageId: msg.id
            } 
          });
          
          if (exists) {
            hasMore = false;
            break;
          }

          let details: any;
          try {
            details = await gmail.users.messages.get({
              userId: 'me',
              id: msg.id,
              format: 'metadata',
              metadataHeaders: ['Subject', 'From', 'Date']
            });
          } catch (e) {
            console.error(`Failed to fetch message details for ${msg.id}:`, e);
            continue;
          }

          const headers = details.data.payload?.headers;
          const subject = headers?.find((h: any) => h.name === 'Subject')?.value || 'No Subject';
          const from = headers?.find((h: any) => h.name === 'From')?.value || 'Unknown Sender';
          const dateStr = headers?.find((h: any) => h.name === 'Date')?.value;
          const date = dateStr ? new Date(dateStr) : new Date();

          // Check if this sender is marked as important by the user
          const existingImportant = await prisma.email.findFirst({
            where: {
              gmailAccountId: account.id,
              sender: from,
              isImportant: true
            }
          });
          const isEmailImportant = !!existingImportant;

          let createdEmail: any;
          try {
            createdEmail = await prisma.email.create({
              data: {
                gmailMessageId: msg.id,
                gmailAccountId: account.id,
                threadId: details.data.threadId || msg.id,
                subject,
                sender: from,
                snippet: details.data.snippet || '',
                receivedAt: date,
                isRead: !details.data.labelIds?.includes('UNREAD'),
                isImportant: isEmailImportant
              }
            });
          } catch (createErr: any) {
            if (createErr.code === 'P2002') {
              // Duplicate already synced, safely skip
              continue;
            }
            throw createErr;
          }

          let summaryText = '';
          if (autoSummarize && isEmailImportant) {
            const aiRes = await generateGeminiSummary(createdEmail, summaryLength);
            summaryText = aiRes.summary;
            await prisma.emailSummary.create({
              data: {
                emailId: createdEmail.id,
                summary: aiRes.summary,
                priority: aiRes.priority,
                actionItems: JSON.stringify(aiRes.actionItems),
                deadline: aiRes.deadline,
                status: 'completed'
              }
            });
          }

          const senderName = from.split('<')[0].trim().replace(/^["']|["']$/g, '') || from;
          const senderEmailMatch = from.match(/<([^>]+)>/);
          const senderEmail = senderEmailMatch ? senderEmailMatch[1] : (from.includes('@') ? from : '');

          // Check if we should notify for this email
          if (settings?.inAppNotifications || settings?.desktopNotifications) {
            if (!settings?.importantOnly || isEmailImportant) {
              newEmailsToNotify.push({
                id: createdEmail.id,
                recipient: account.email,
                sender: senderName,
                senderEmail: senderEmail,
                rawSender: from,
                subject: subject,
                summary: summaryText || createdEmail.snippet || 'New email received',
                gmailLink: `https://mail.google.com/mail/u/0/#all/${createdEmail.threadId || createdEmail.gmailMessageId}`
              });
            }
          }

          syncedCount++;
        }

        if (hasMore) {
          pageToken = response.data.nextPageToken;
          if (!pageToken) hasMore = false;
        }
      }

      await prisma.gmailAccount.update({
        where: { id: account.id },
        data: { lastSyncAt: new Date() }
      });
    }

    res.json({ success: true, syncedCount, newEmails: newEmailsToNotify });
  } catch (err) {
    console.error('Email sync error:', err);
    res.status(500).json({ error: 'Failed to sync emails' });
  } finally {
    activeSyncs.delete(userId);
  }
};

export const getEmails = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  try {
    const emails = await prisma.email.findMany({
      where: { gmailAccount: { userId } },
      orderBy: { receivedAt: 'desc' },
      include: {
        gmailAccount: { select: { email: true } },
        summary: true
      }
    });
    res.json(emails);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
};

export const updateEmailImportant = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const { id } = req.params;
  const { isImportant } = req.body;

  try {
    // Verify the email belongs to an account owned by this user
    const email = await prisma.email.findUnique({
      where: { id },
      include: { gmailAccount: true }
    });

    if (!email || email.gmailAccount.userId !== userId) {
      return res.status(404).json({ error: 'Email not found or unauthorized' });
    }

    const updatedEmail = await prisma.email.update({
      where: { id },
      data: { isImportant }
    });

    res.json(updatedEmail);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update email importance' });
  }
};

export const updateSenderImportant = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const { sender, isImportant } = req.body;

  try {
    const accounts = await prisma.gmailAccount.findMany({ where: { userId } });
    const accountIds = accounts.map(a => a.id);

    const updated = await prisma.email.updateMany({
      where: {
        gmailAccountId: { in: accountIds },
        sender: sender
      },
      data: { isImportant }
    });

    res.json({ updatedCount: updated.count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update sender emails' });
  }
};

export const updateEmailRead = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const { id } = req.params;

  try {
    const email = await prisma.email.findUnique({
      where: { id },
      include: { gmailAccount: true }
    });

    if (!email || email.gmailAccount.userId !== userId) {
      return res.status(404).json({ error: 'Email not found or unauthorized' });
    }

    const updatedEmail = await prisma.email.update({
      where: { id },
      data: { isRead: true }
    });

    res.json(updatedEmail);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update email read status' });
  }
};

export const getEmailById = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const { id } = req.params;

  try {
    const email = await prisma.email.findUnique({
      where: { id },
      include: {
        gmailAccount: {
          select: {
            id: true,
            email: true,
            displayName: true,
            accessToken: true,
            refreshToken: true,
            userId: true
          }
        },
        summary: true
      }
    });

    if (!email || email.gmailAccount.userId !== userId) {
      return res.status(404).json({ error: 'Email not found or unauthorized' });
    }

    // Automatically mark as read if not already read
    if (!email.isRead) {
      await prisma.email.update({
        where: { id },
        data: { isRead: true }
      });
      email.isRead = true;
    }

    let fullBodyHtml: string | null = null;
    let fullBodyText: string | null = null;

    // Try fetching full email body from Gmail API if credentials exist
    try {
      const auth = getOAuthClient(email.gmailAccount.accessToken, email.gmailAccount.refreshToken);
      const gmail = google.gmail({ version: 'v1', auth });
      const msgRes = await gmail.users.messages.get({
        userId: 'me',
        id: email.gmailMessageId,
        format: 'full'
      });

      const payload = msgRes.data.payload;
      if (payload) {
        const extractBody = (part: any) => {
          if (part.mimeType === 'text/html' && part.body?.data) {
            fullBodyHtml = Buffer.from(part.body.data, 'base64').toString('utf-8');
          } else if (part.mimeType === 'text/plain' && part.body?.data && !fullBodyText) {
            fullBodyText = Buffer.from(part.body.data, 'base64').toString('utf-8');
          }
          if (part.parts && Array.isArray(part.parts)) {
            for (const subPart of part.parts) {
              extractBody(subPart);
            }
          }
        };

        extractBody(payload);
      }
    } catch (apiErr) {
      // Graceful fallback to stored snippet
    }

    const { accessToken, refreshToken, ...safeAccount } = email.gmailAccount;

    res.json({
      ...email,
      gmailAccount: safeAccount,
      bodyHtml: fullBodyHtml,
      bodyText: fullBodyText || email.snippet || 'No message content available.'
    });
  } catch (err) {
    console.error('Error in getEmailById:', err);
    res.status(500).json({ error: 'Failed to fetch email details' });
  }
};

