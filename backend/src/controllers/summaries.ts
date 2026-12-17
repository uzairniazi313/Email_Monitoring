import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// This is a mock AI summarizer for the demo. 
// In production, we would use openai.chat.completions.create(...) here.
export const generateMockSummary = (email: any, length: string) => {
  const senderName = email.sender.split('<')[0].trim();
  const dateStr = new Date(email.receivedAt).toLocaleDateString();
  const snippet = email.snippet || "No body content available.";
  
  if (length === 'short') {
    return `• From: ${senderName}\n• Subject: ${email.subject}\n• Details: ${snippet}\n• Date: ${dateStr}`;
  } else if (length === 'detailed') {
    return `Comprehensive Analysis:\n\nSender Information: This message was dispatched by ${senderName} on ${dateStr}.\n\nSubject Context: The primary topic is "${email.subject}".\n\nContent Overview: Upon reviewing the body of the email, the key information extracted is as follows:\n"${snippet}"\n\nNext Steps: Please review the extracted information above. Depending on the context of the snippet, a follow-up response or further action may be necessary on your end.`;
  } else {
    // medium (default)
    return `This email from ${senderName} was received on ${dateStr} regarding "${email.subject}". The core message highlights: "${snippet}". Please review this information to see if any action is needed.`;
  }
};

export const determineActionItems = (email: { subject?: string; snippet?: string; sender?: string }): string[] => {
  const text = `${email?.subject || ''} ${email?.snippet || ''}`.toLowerCase();
  const sender = (email?.sender || '').toLowerCase();

  // 1. Action Required patterns
  const isActionRequired = 
    /\b(action required|action needed|urgent|respond|reply|confirm|confirmation|approve|approval|verify|verification|deadline|due|pay|payment|bill due|security alert|reset password|attention)\b/i.test(text);

  // 2. Review Data patterns
  const isReviewData = 
    /\b(review|report|data|analytics|metrics|shared|permission|access|audit|receipt|statement|document|attached|file|spreadsheet|account data)\b/i.test(text);

  // 3. Sender Update patterns
  const isSenderUpdate = 
    /\b(update|newsletter|announcement|release|terms|policy|digest|welcome|notification|notice|status|completed|successful|dispatched)\b/i.test(text) ||
    sender.includes('noreply') || sender.includes('no-reply') || sender.includes('notification');

  if (isActionRequired) {
    return ["Action required"];
  }

  if (isReviewData) {
    return ["Review data"];
  }

  if (isSenderUpdate) {
    return ["Sender update"];
  }

  // Fallback
  if (text.includes('data') || text.includes('account') || text.includes('google')) {
    return ["Review data"];
  }

  return ["Sender update"];
};

export interface GeminiSummaryResult {
  summary: string;
  priority: string;
  actionItems: string[];
  deadline?: string | null;
}

export const determinePriorityFallback = (email: any): string => {
  const text = `${email?.subject || ''} ${email?.snippet || ''}`.toLowerCase();
  if (/\b(urgent|asap|action required|important|deadline|alert|security|verify|immediate|due)\b/i.test(text)) {
    return 'High';
  }
  if (/\b(newsletter|update|digest|promotion|marketing|weekly)\b/i.test(text)) {
    return 'Low';
  }
  return 'Normal';
};

// Gemini 3.5 Flash-Lite AI Summarizer
export const generateGeminiSummary = async (
  email: any,
  length: string = 'medium'
): Promise<GeminiSummaryResult> => {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not set in environment; using local fallback summarizer.');
    return {
      summary: generateMockSummary(email, length),
      priority: determinePriorityFallback(email),
      actionItems: determineActionItems(email),
      deadline: null
    };
  }

  const lengthGuide = {
    short: 'Create a concise summary in 2-3 clear bullet points focusing strictly on what matters.',
    medium: 'Create a well-crafted paragraph summary (3-4 sentences) highlighting sender intent, core details, and takeaways.',
    detailed: 'Create a comprehensive structured summary with full context, core message, and next step takeaways.'
  }[length] || 'Create a concise, professional summary.';

  const prompt = `You are MailMind AI, an intelligent executive email analysis assistant powered by Google Gemini.
Analyze the following email and generate a structured JSON summary.

EMAIL METADATA:
Sender: ${email.sender || 'Unknown'}
Subject: ${email.subject || '(No Subject)'}
Received At: ${email.receivedAt ? new Date(email.receivedAt).toLocaleString() : 'Recent'}
Content / Snippet:
${email.snippet || email.bodyText || 'No email body available.'}

INSTRUCTIONS:
1. Summary Length Style: ${lengthGuide}
2. Determine Priority: Must be exactly "High", "Normal", or "Low" ("High" if time-sensitive, urgent, financial, security alert, or requires immediate reply).
3. Determine Key Action Items: Choose 1-3 concise action tags (e.g. "Action required", "Review data", "Sender update", "Confirmation needed", "Payment due").
4. Extract Deadline: If there is any deadline or meeting time mentioned, extract it concisely (e.g. "Tomorrow at 10 AM", "Friday", "Oct 20"), otherwise return null.

Return ONLY a valid JSON object without markdown or code fences:
{
  "summary": "...",
  "priority": "High" | "Normal" | "Low",
  "actionItems": ["..."],
  "deadline": "..." or null
}`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1000
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API attempt ${attempt} error:`, errorText);
        if (attempt === 2) break;
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (rawText) {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();

        const parsed = JSON.parse(cleaned);
        return {
          summary: parsed.summary || rawText,
          priority: ['High', 'Normal', 'Low'].includes(parsed.priority) ? parsed.priority : 'Normal',
          actionItems: Array.isArray(parsed.actionItems) && parsed.actionItems.length > 0 ? parsed.actionItems : determineActionItems(email),
          deadline: parsed.deadline || null
        };
      }
    } catch (err) {
      console.error(`Gemini API attempt ${attempt} exception:`, err);
    }
  }

  // Fallback if offline/network error
  return {
    summary: generateMockSummary(email, length),
    priority: determinePriorityFallback(email),
    actionItems: determineActionItems(email),
    deadline: null
  };
};

export const summarizeEmail = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const { emailId } = req.body;
  
  if (!emailId) {
    return res.status(400).json({ error: 'emailId is required' });
  }

  try {
    const email = await prisma.email.findUnique({
      where: { id: emailId },
      include: { gmailAccount: true }
    });

    if (!email || email.gmailAccount.userId !== userId) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const settings = await prisma.userSettings.findUnique({ where: { userId } });
    const summaryLength = settings?.summaryLength || 'medium';

    // Generate real summary using Gemini 3.5 Flash-Lite
    const aiResult = await generateGeminiSummary(email, summaryLength);
    
    // Check if summary already exists
    const existing = await prisma.emailSummary.findUnique({
      where: { emailId }
    });

    if (existing) {
      // Update it with the new length and touch updatedAt
      const updated = await prisma.emailSummary.update({
        where: { emailId },
        data: {
          summary: aiResult.summary,
          priority: aiResult.priority,
          actionItems: JSON.stringify(aiResult.actionItems),
          deadline: aiResult.deadline,
          status: 'completed',
          updatedAt: new Date()
        }
      });
      return res.json(updated);
    }

    const dbSummary = await prisma.emailSummary.create({
      data: {
        emailId: email.id,
        summary: aiResult.summary,
        priority: aiResult.priority,
        actionItems: JSON.stringify(aiResult.actionItems),
        deadline: aiResult.deadline,
        status: 'completed',
        updatedAt: new Date()
      }
    });

    res.json(dbSummary);
  } catch (err) {
    console.error('Summary Error:', err);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
};

export const getSummaries = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  try {
    // We fetch summaries by joining through the email table
    const summaries = await prisma.emailSummary.findMany({
      where: {
        email: {
          gmailAccount: {
            userId: userId
          }
        }
      },
      include: {
        email: {
          select: {
            id: true,
            subject: true,
            sender: true,
            snippet: true,
            receivedAt: true,
            gmailMessageId: true,
            threadId: true,
            gmailAccount: {
              select: {
                email: true
              }
            }
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    // Dynamically refine actionItems for each email to show only its specific required button
    const refinedSummaries = summaries.map(s => {
      let items: string[] = [];
      try {
        items = s.actionItems ? JSON.parse(s.actionItems) : [];
      } catch {
        items = [];
      }

      // If legacy had 3 items or empty, determine the single most appropriate button
      if (items.length !== 1) {
        items = determineActionItems(s.email as any);
      }

      return {
        ...s,
        actionItems: JSON.stringify(items)
      };
    });

    res.json(refinedSummaries);
  } catch (err) {
    console.error('Fetch Summary Error:', err);
    res.status(500).json({ error: 'Failed to fetch summaries' });
  }
};

export const clearSummaries = async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  try {
    const deleted = await prisma.emailSummary.deleteMany({
      where: {
        email: {
          gmailAccount: {
            userId: userId
          }
        }
      }
    });
    res.json({ success: true, count: deleted.count });
  } catch (err) {
    console.error('Clear Summary Error:', err);
    res.status(500).json({ error: 'Failed to clear summaries' });
  }
};
