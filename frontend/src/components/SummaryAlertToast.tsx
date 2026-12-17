import React from 'react';
import { Sparkles, X, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface SummaryAlertToastProps {
  id: string | number;
  subject: string;
  sender?: string;
  onView?: () => void;
}

export default function SummaryAlertToast({
  id,
  subject,
  sender,
  onView
}: SummaryAlertToastProps) {
  return (
    <div className="w-[460px] max-w-[calc(100vw-32px)] bg-white rounded-2xl shadow-[0_20px_50px_rgba(2,32,73,0.22)] border border-brand-navy/15 font-sans flex flex-col pointer-events-auto overflow-hidden transition-all animate-in slide-in-from-top-4 duration-200">
      {/* Top Header Bar */}
      <div className="bg-brand-navy text-white flex justify-between items-center px-4 py-3 border-b border-brand-yellow/20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-brand-yellow/20 text-brand-yellow border border-brand-yellow/30 flex items-center justify-center shrink-0">
            <Sparkles size={15} />
          </div>
          <span className="text-xs font-bold tracking-wider text-white shrink-0">
            AI SUMMARY GENERATED
          </span>
          <span className="text-[10px] font-bold bg-brand-yellow text-brand-navy px-2 py-0.5 rounded-full uppercase shrink-0">
            Top of List
          </span>
        </div>
        <button
          onClick={() => toast.dismiss(id)}
          className="text-gray-300 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors shrink-0 ml-2 cursor-pointer"
          title="Dismiss"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body Content */}
      <div className="p-4 flex flex-col gap-2.5 bg-brand-offwhite/30">
        <div className="flex items-start gap-2.5">
          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 size={13} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-brand-navy truncate">
              {subject || 'Email Subject'}
            </h4>
            {sender && (
              <p className="text-[11px] text-brand-navy/60 truncate mt-0.5">
                From: {sender}
              </p>
            )}
            <p className="text-[11px] font-medium text-emerald-700 mt-1 flex items-center gap-1">
              Summary generated and placed at the top of your Summaries tab.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-navy/10 mt-1">
          <button
            onClick={() => toast.dismiss(id)}
            className="px-3 py-1.5 text-xs text-brand-navy/60 hover:text-brand-navy font-semibold rounded-lg hover:bg-brand-navy/5 transition-colors cursor-pointer"
          >
            Dismiss
          </button>
          <button
            onClick={() => {
              toast.dismiss(id);
              if (onView) onView();
              else window.location.href = '/summaries';
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-navy hover:bg-brand-navy/90 text-brand-yellow rounded-lg text-xs font-bold transition-all shadow-xs hover:shadow cursor-pointer"
          >
            <span>View in Summaries</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
