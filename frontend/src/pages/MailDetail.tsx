import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Star,
  Clock,
  AtSign,
  ExternalLink,
  Mail,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

export default function MailDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [email, setEmail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    fetchEmailDetails();
  }, [id, token]);

  const fetchEmailDetails = async () => {
    const activeToken = localStorage.getItem('token') || token;
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/emails/${id}`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });

      if (res.ok) {
        const data = await res.json();
        setEmail(data);
      } else {
        toast.error('Email not found or access denied');
      }
    } catch (err) {
      console.error('Error fetching email details:', err);
      toast.error('Failed to load email details');
    } finally {
      setLoading(false);
    }
  };

  const toggleImportant = async () => {
    if (!email) return;
    const newStatus = !email.isImportant;
    setEmail({ ...email, isImportant: newStatus });

    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch(`http://localhost:5000/api/emails/${email.id}/important`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ isImportant: newStatus })
      });
      if (!res.ok) {
        setEmail({ ...email, isImportant: !newStatus });
        toast.error('Failed to update importance');
      } else {
        toast.success(newStatus ? 'Marked as important' : 'Unmarked from important');
      }
    } catch {
      setEmail({ ...email, isImportant: !newStatus });
      toast.error('Network error updating importance');
    }
  };

  const handleGenerateSummary = async () => {
    if (!email) return;
    setSummarizing(true);
    const activeToken = localStorage.getItem('token') || token;

    try {
      const res = await fetch('http://localhost:5000/api/summaries/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ emailId: email.id })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success('AI Summary generated successfully!');
        setEmail((prev: any) => ({
          ...prev,
          summary: data
        }));
      } else {
        toast.error('Failed to generate AI summary');
      }
    } catch (err) {
      toast.error('Error generating summary');
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-brand-navy/60">
        <div className="w-9 h-9 border-3 border-brand-yellow border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-semibold">Loading email content...</p>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mb-4 shadow-xs">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-brand-navy mb-1">Email Not Found</h3>
        <p className="text-sm text-brand-navy/60 mb-6 max-w-sm">
          This email might have been removed or does not exist in your monitored mailboxes.
        </p>
        <button
          onClick={() => navigate('/inbox')}
          className="px-4 py-2 bg-brand-navy text-white rounded-xl text-xs font-bold hover:bg-brand-navy/90 transition-all cursor-pointer"
        >
          Return to Inbox
        </button>
      </div>
    );
  }

  const senderInitial = (email.sender || 'U').charAt(0).toUpperCase();
  const gmailWebUrl = `https://mail.google.com/mail/u/0/#all/${email.threadId || email.gmailMessageId}`;

  return (
    <div className="space-y-5 h-full flex flex-col overflow-hidden">
      {/* Top Navigation & Action Bar */}
      <div className="flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/inbox')}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-white border border-brand-navy/15 hover:border-brand-navy/35 rounded-xl text-xs font-bold text-brand-navy transition-all shadow-xs cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Inbox</span>
          </button>
          <span className="text-xs text-brand-navy/40 font-medium hidden sm:inline">
            / Details
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Important Star Toggle */}
          <button
            onClick={toggleImportant}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
              email.isImportant
                ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                : 'bg-white text-brand-navy/60 border-brand-navy/15 hover:bg-brand-navy/5'
            }`}
            title={email.isImportant ? 'Unmark important' : 'Mark as important'}
          >
            <Star className={`w-4 h-4 ${email.isImportant ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span className="hidden md:inline">{email.isImportant ? 'Important' : 'Star'}</span>
          </button>

          {/* AI Summarize Button */}
          <button
            onClick={handleGenerateSummary}
            disabled={summarizing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-yellow hover:bg-brand-yellow/85 text-brand-navy font-bold rounded-xl text-xs transition-all shadow-xs disabled:opacity-50 cursor-pointer"
            title="Generate or update AI summary"
          >
            <Sparkles className={`w-4 h-4 ${summarizing ? 'animate-spin' : ''}`} />
            <span>{summarizing ? 'Generating...' : email.summary ? 'Regenerate Summary' : 'Summarize with AI'}</span>
          </button>

          {/* Optional External Gmail link */}
          <a
            href={gmailWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-white border border-brand-navy/15 hover:bg-brand-navy/5 text-brand-navy/70 hover:text-brand-navy rounded-xl text-xs transition-all shadow-xs"
            title="Open in Gmail (External)"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Main Mail Reader Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-brand-navy/10 flex-1 overflow-y-auto flex flex-col">
        {/* Email Header */}
        <div className="p-6 border-b border-brand-navy/10 space-y-4 bg-brand-offwhite/20">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-brand-navy leading-snug">
              {email.subject || '(No Subject)'}
            </h1>
            <span className="text-xs font-semibold text-brand-navy/50 flex items-center gap-1 shrink-0 self-start mt-1">
              <Clock className="w-3.5 h-3.5" />
              {new Date(email.receivedAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-navy text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0">
                {senderInitial}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-brand-navy truncate">{email.sender}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-brand-navy/60 mt-0.5">
                  <span>To:</span>
                  <span className="bg-brand-navy/5 text-brand-navy/80 px-2 py-0.5 rounded font-mono text-[11px] border border-brand-navy/10">
                    {email.gmailAccount?.email}
                  </span>
                </div>
              </div>
            </div>

            {/* View Mode Toggle if HTML is present */}
            {email.bodyHtml && (
              <div className="flex items-center gap-1 bg-brand-navy/5 p-1 rounded-xl border border-brand-navy/10 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('html')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    viewMode === 'html' ? 'bg-brand-navy text-white shadow-xs' : 'text-brand-navy/60 hover:text-brand-navy'
                  }`}
                >
                  Formatted
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('text')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    viewMode === 'text' ? 'bg-brand-navy text-white shadow-xs' : 'text-brand-navy/60 hover:text-brand-navy'
                  }`}
                >
                  Plain Text
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI Summary Banner (if available) */}
        {email.summary && (
          <div className="mx-6 mt-6 p-5 rounded-2xl bg-amber-50/60 border border-brand-yellow/30 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-brand-yellow/20 text-brand-navy flex items-center justify-center font-bold">
                  <Sparkles className="w-4 h-4 text-brand-yellow fill-brand-yellow" />
                </div>
                <h3 className="font-bold text-sm text-brand-navy">AI Intelligence Brief</h3>
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                email.summary.priority === 'High'
                  ? 'bg-red-100 text-red-800 border-red-200'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}>
                {email.summary.priority || 'Normal'} Priority
              </span>
            </div>

            <p className="text-xs sm:text-sm text-brand-navy/85 leading-relaxed whitespace-pre-line bg-white/70 p-3.5 rounded-xl border border-brand-yellow/20 shadow-2xs">
              {email.summary.summary}
            </p>

            {email.summary.deadline && (
              <div className="text-[11px] font-semibold text-brand-navy/70 flex items-center gap-1.5 pt-1">
                <Clock className="w-3.5 h-3.5 text-brand-yellow" />
                <span>Deadline: {email.summary.deadline}</span>
              </div>
            )}
          </div>
        )}

        {/* Email Body Content */}
        <div className="p-6 flex-1">
          {viewMode === 'html' && email.bodyHtml ? (
            <div className="w-full overflow-x-auto bg-white rounded-xl">
              <div
                className="email-html-body prose max-w-none text-brand-navy/90 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: email.bodyHtml }}
              />
            </div>
          ) : (
            <div className="whitespace-pre-wrap font-sans text-sm text-brand-navy/85 leading-relaxed bg-brand-offwhite/30 p-6 rounded-xl border border-brand-navy/5 shadow-inner">
              {email.bodyText || email.snippet || 'No message content available.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
