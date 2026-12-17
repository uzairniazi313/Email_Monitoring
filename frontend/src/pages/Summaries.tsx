import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { 
  ArrowUpRight, 
  AlertCircle, 
  FileSearch, 
  Bell, 
  Sparkles, 
  Trash2,
  Mail
} from 'lucide-react';

interface ActionButtonConfig {
  type: 'action' | 'review' | 'update';
  label: string;
  icon: React.ReactNode;
  badgeClass: string;
}

const getActionButtonConfig = (rawItem: string): ActionButtonConfig => {
  const lower = (rawItem || '').toLowerCase();

  if (lower.includes('action')) {
    return {
      type: 'action',
      label: 'Action required',
      icon: <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
      badgeClass: 'bg-amber-100/90 hover:bg-amber-200 text-amber-800 border-amber-300'
    };
  }

  if (lower.includes('review') || lower.includes('data')) {
    return {
      type: 'review',
      label: 'Review data',
      icon: <FileSearch className="w-3.5 h-3.5 text-blue-600 shrink-0" />,
      badgeClass: 'bg-blue-100/90 hover:bg-blue-200 text-blue-800 border-blue-300'
    };
  }

  return {
    type: 'update',
    label: 'Sender update',
    icon: <Bell className="w-3.5 h-3.5 text-indigo-600 shrink-0" />,
    badgeClass: 'bg-indigo-100/90 hover:bg-indigo-200 text-indigo-800 border-indigo-300'
  };
};

const resolveSingleActionItem = (summary: any): string => {
  let items: string[] = [];
  try {
    if (summary.actionItems) {
      items = JSON.parse(summary.actionItems);
    }
  } catch {
    items = [];
  }

  if (items && items.length === 1 && typeof items[0] === 'string') {
    return items[0];
  }

  // If multiple items exist from legacy data, pick the single highest priority
  if (items && items.length > 1) {
    if (items.some(i => i.toLowerCase().includes('action'))) return 'Action required';
    if (items.some(i => i.toLowerCase().includes('review') || i.toLowerCase().includes('data'))) return 'Review data';
    return 'Sender update';
  }

  // Fallback by inspecting email text
  const text = `${summary.email?.subject || ''} ${summary.email?.snippet || ''}`.toLowerCase();
  if (/\b(action|urgent|respond|reply|confirm|approve|verify|deadline|due|pay|payment|security alert|reset password)\b/i.test(text)) {
    return 'Action required';
  }
  if (/\b(review|report|data|analytics|metrics|statement|document|attached|file)\b/i.test(text)) {
    return 'Review data';
  }
  return 'Sender update';
};

const getGmailUrl = (summary: any): string => {
  const msgId = summary?.email?.threadId || summary?.email?.gmailMessageId;
  const subject = summary?.email?.subject;

  if (msgId) {
    return `https://mail.google.com/mail/u/0/#all/${msgId}`;
  } else if (subject) {
    return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(subject)}`;
  }
  return 'https://mail.google.com/mail/u/0/#all';
};

export default function Summaries() {
  const navigate = useNavigate();
  const [summaries, setSummaries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      fetchSummaries();
    }
  }, [token]);

  const fetchSummaries = async () => {
    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch('http://localhost:5000/api/summaries', {
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        const sorted = Array.isArray(data)
          ? data.sort((a: any, b: any) => {
              const timeA = new Date(a.updatedAt || a.createdAt).getTime();
              const timeB = new Date(b.updatedAt || b.createdAt).getTime();
              return timeB - timeA;
            })
          : [];
        setSummaries(sorted);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all summaries? This cannot be undone.')) return;
    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch('http://localhost:5000/api/summaries/clear', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        setSummaries([]);
      }
    } catch (err) {
      console.error('Failed to clear summaries', err);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <header className="mb-4 shrink-0 flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">AI Summaries</h2>
          <p className="text-brand-navy/70 mt-1">Quick insights and highlights from your important emails.</p>
        </div>
        {!loading && summaries.length > 0 && (
          <div className="flex items-center gap-3">
            <button 
              onClick={handleClearAll}
              className="text-xs font-semibold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg border border-red-100 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
            <div className="bg-brand-navy/5 px-3 py-1.5 rounded-lg text-sm font-medium text-brand-navy/70 border border-brand-navy/10 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-yellow" />
              Total Summarized: <span className="text-brand-navy font-bold">{summaries.length}</span>
            </div>
          </div>
        )}
      </header>

      <div className="bg-white rounded-xl shadow-sm border border-brand-navy/10 flex-1 overflow-hidden flex flex-col min-h-[500px]">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-brand-navy/50">
            Loading summaries...
          </div>
        ) : summaries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <div className="w-16 h-16 bg-brand-yellow/20 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-yellow">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-medium text-brand-navy mb-2">No summaries yet</h3>
            <p className="text-brand-navy/60 mb-6 max-w-md mx-auto">Go to your Inbox and click 'Summarize' on an email to generate AI insights.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {summaries.map((summary, index) => {
              const singleItem = resolveSingleActionItem(summary);
              const config = getActionButtonConfig(singleItem);
              const gmailUrl = getGmailUrl(summary);
              const recipientEmail = summary.email?.gmailAccount?.email;

              return (
                <div key={summary.id} className="bg-brand-offwhite/30 rounded-xl p-5 border border-brand-navy/5 hover:border-brand-navy/15 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-brand-navy text-base tracking-tight truncate">
                        {summary.email?.subject || '(No Subject)'}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-brand-navy/60">
                        <span className="truncate">
                          <strong className="text-brand-navy/70">From:</strong> {summary.email?.sender}
                        </span>
                        {recipientEmail && (
                          <span className="truncate text-brand-navy/50">
                            • <strong className="text-brand-navy/60">To:</strong> {recipientEmail}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-start">
                      {index === 0 && (
                        <span className="bg-brand-yellow/25 text-brand-navy border border-brand-yellow/40 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                          <Sparkles className="w-3 h-3 text-brand-navy" />
                          Latest
                        </span>
                      )}
                      <span className="text-xs text-brand-navy/40">
                        {new Date(summary.updatedAt || summary.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                  
                  <div className="bg-white p-4 rounded-lg shadow-xs border border-brand-navy/5 mb-4">
                    <p className="text-brand-navy/80 text-sm leading-relaxed whitespace-pre-line">{summary.summary}</p>
                  </div>
                  
                  {/* Single Context-Specific Action Button that opens direct Gmail link */}
                  <div className="pt-3 border-t border-brand-navy/5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h5 className="text-[11px] font-semibold text-brand-navy/50 uppercase tracking-wider mb-1.5">
                        Key Takeaway / Action
                      </h5>
                      <button
                        type="button"
                        onClick={() => navigate(`/inbox/${summary.emailId}`)}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 shadow-xs hover:shadow-md cursor-pointer group ${config.badgeClass}`}
                        title={`View email inside MailMind: ${summary.email?.subject || ''}`}
                      >
                        {config.icon}
                        <span>{config.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/inbox/${summary.emailId}`)}
                        className="text-xs font-bold text-brand-navy hover:text-brand-yellow flex items-center gap-1 transition-colors cursor-pointer"
                        title="View full email details right here on the website"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>View Email</span>
                      </button>
                      <a
                        href={gmailUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-brand-navy/40 hover:text-brand-navy flex items-center gap-1 transition-colors group"
                        title="Open original thread in Gmail"
                      >
                        <span>Gmail</span>
                        <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 transition-all" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
