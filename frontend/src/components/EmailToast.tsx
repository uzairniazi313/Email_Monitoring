import React from 'react';
import { Bell, X, ArrowUpRight, Sparkles, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface EmailToastProps {
  id: string | number;
  emailId?: string;
  recipient: string;
  sender: string;
  senderEmail?: string;
  subject: string;
  summary: string;
  timeAgo: string;
  gmailLink: string;
}

function parseSummaryToBullets(text: string): string[] {
  if (!text) return [];

  // 1. If text has explicit line breaks
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return lines
      .map(line => line.replace(/^([•\-\*]|\d+[\.\)])\s*/, '').trim())
      .filter(Boolean);
  }

  // 2. If text contains numbered points like "1. ... 2. ..."
  if (/\b\d+[\.\)]\s+/.test(text)) {
    const parts = text
      .split(/(?=\b\d+[\.\)]\s+)/)
      .map(p => p.trim())
      .filter(Boolean);
    if (parts.length > 1) {
      return parts
        .map(p => p.replace(/^\d+[\.\)]\s*/, '').trim())
        .filter(Boolean);
    }
  }

  // 3. If text contains explicit bullet symbols (•) or inline dashes
  if (text.includes('•')) {
    const parts = text.split('•').map(p => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      return parts;
    }
  }

  // 4. Split by distinct sentences if multi-sentence
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 5);

  if (sentences.length > 1) {
    return sentences;
  }

  return [text.trim()];
}

export default function EmailToast({ 
  id, 
  recipient, 
  sender, 
  senderEmail, 
  subject, 
  summary, 
  timeAgo, 
  gmailLink 
}: EmailToastProps) {
  const bulletPoints = parseSummaryToBullets(summary);

  // Parse sender name & email safely
  let finalSenderName = sender;
  let finalSenderEmail = senderEmail;

  if (!finalSenderEmail && sender && sender.includes('<') && sender.includes('>')) {
    const match = sender.match(/^(.*?)\s*<([^>]+)>/);
    if (match) {
      finalSenderName = match[1].trim().replace(/^["']|["']$/g, '');
      finalSenderEmail = match[2].trim();
    }
  }

  return (
    <div className="w-[520px] max-w-[calc(100vw-32px)] bg-[#fdfcfa] rounded-2xl shadow-[0_20px_50px_rgba(2,32,73,0.18)] border border-gray-200/90 font-sans flex flex-col pointer-events-auto overflow-hidden transition-all">
      {/* Top Header Bar: NEW EMAIL ALERT + (Receiver Email) */}
      <div className="bg-[#022049] text-white flex justify-between items-center px-5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-6 h-6 rounded-full bg-[#f59e0b]/20 flex items-center justify-center shrink-0">
            <Bell size={13} className="text-[#f59e0b]" />
          </div>
          <span className="text-xs font-bold tracking-wider text-white shrink-0">NEW EMAIL ALERT</span>
          {recipient && (
            <span className="text-[11px] font-mono tracking-wide bg-white/10 text-[#fef08a] px-2.5 py-0.5 rounded-full uppercase border border-white/10 truncate max-w-[240px]">
              {recipient}
            </span>
          )}
        </div>
        <button 
          onClick={() => toast.dismiss(id)}
          className="text-gray-300 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors shrink-0 ml-2"
          title="Dismiss"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-5 flex flex-col gap-3">
        {/* Sender Row: Sender: Name (email@example.com) */}
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider shrink-0 w-16">
            Sender:
          </span>
          <div className="text-sm font-bold text-gray-900 leading-snug break-all flex-1">
            {finalSenderName}{' '}
            {finalSenderEmail ? (
              <span className="font-normal text-gray-600">({finalSenderEmail})</span>
            ) : null}
          </div>
        </div>

        {/* Title Row: Title: Subject of email */}
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider shrink-0 w-16">
            Title:
          </span>
          <div className="text-sm font-semibold text-gray-800 leading-snug flex-1">
            {subject}
          </div>
        </div>
        
        {/* AI Summary Box: AI Summary: + Bullet Points */}
        <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-gray-200/80 shadow-xs flex flex-col gap-2 mt-0.5">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900 border-b border-gray-100 pb-1.5">
            <Sparkles size={14} className="text-[#f59e0b]" />
            <span className="tracking-wide">AI Summary:</span>
          </div>
          
          <ul className="space-y-1.5 pl-0.5">
            {bulletPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-2.5 text-xs text-gray-700 leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] mt-1.5 shrink-0" />
                <span className="flex-1">{point}</span>
              </li>
            ))}
          </ul>
        </div>
        
        {/* Footer Actions: Left: Time | Right: Open Email */}
        <div className="flex justify-between items-center pt-2 border-t border-gray-100 mt-0.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 font-medium">
            <Clock size={12} />
            {timeAgo}
          </span>
          <button 
            type="button"
            onClick={() => {
              toast.dismiss(id);
              if (emailId) {
                window.location.href = `/inbox/${emailId}`;
              } else if (gmailLink) {
                window.open(gmailLink, '_blank');
              }
            }}
            className="inline-flex items-center gap-1.5 bg-[#022049] hover:bg-[#03306d] text-white text-xs font-semibold px-4 py-1.5 rounded-lg shadow-xs hover:shadow transition-all cursor-pointer"
          >
            <span>Open email</span>
            <ArrowUpRight size={13} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
