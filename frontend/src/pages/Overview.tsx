import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import SummaryAlertToast from '../components/SummaryAlertToast';

export default function Overview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      fetchOverview();
    }
  }, [token]);

  const fetchOverview = async () => {
    const activeToken = localStorage.getItem('token') || token;
    try {
      setLoading(true);
      const res = await fetch('http://localhost:5000/api/dashboard/overview', {
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return <div className="h-full flex items-center justify-center text-brand-navy/50">Loading dashboard...</div>;
  }

  if (!data) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <p className="text-red-500 font-medium mb-3">Failed to load dashboard data.</p>
        <button 
          onClick={fetchOverview}
          className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm hover:bg-brand-navy/90 transition shadow-sm"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="mb-8">
        <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">Welcome to MailMind AI</h2>
        <p className="text-brand-navy/70 mt-1">A calmer way to stay in the loop.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Connected Accounts" value={data.stats.connectedAccounts.toString()} />
        <StatCard title="Unread Emails" value={data.stats.unreadEmails.toString()} />
        <StatCard title="Important Emails" value={data.stats.importantEmails.toString()} highlight />
        <StatCard title="Today's Emails" value={data.stats.todaysEmails.toString()} />
      </div>

      <section className="bg-white rounded-xl shadow-sm border border-brand-navy/10 p-6">
        <h3 className="text-xl font-semibold mb-4">Recent Activity</h3>
        
        {data.recentActivity.length === 0 ? (
          <p className="text-brand-navy/50 py-4 text-sm">No recent activity found. Sync your inbox to see emails here.</p>
        ) : (
          <div className="flex flex-col divide-y divide-brand-navy/10">
            {data.recentActivity.map((activity: any) => (
              <ActivityItem 
                key={activity.id}
                id={activity.id}
                sender={activity.sender} 
                subject={activity.subject} 
                summary={activity.summary} 
                account={activity.account}
                time={new Date(activity.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                important={activity.important}
                gmailMessageId={activity.gmailMessageId}
                isRead={activity.isRead}
                onRead={fetchOverview}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function StatCard({ title, value, highlight }: { title: string, value: string, highlight?: boolean }) {
  return (
    <div className={`p-5 rounded-xl border ${highlight ? 'bg-brand-yellow/10 border-brand-yellow' : 'bg-white border-brand-navy/10'} shadow-sm`}>
      <h4 className="text-sm font-medium text-brand-navy/70">{title}</h4>
      <p className={`text-3xl font-bold mt-2 ${highlight ? 'text-brand-yellow brightness-75' : 'text-brand-navy'}`}>{value}</p>
    </div>
  )
}

function ActivityItem({ id, sender, subject, summary, account, time, important, gmailMessageId, isRead, onRead }: any) {
  const navigate = useNavigate();
  const [summarizing, setSummarizing] = useState(false);

  const markAsReadAndOpen = () => {
    navigate(`/inbox/${id}`);
  };

  const handleSummarize = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const token = localStorage.getItem('token');
    if (!token) return;

    setSummarizing(true);
    try {
      const res = await fetch('http://localhost:5000/api/summaries/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ emailId: id })
      });

      if (res.ok) {
        toast.custom((t) => (
          <SummaryAlertToast
            id={t}
            subject={subject}
            sender={sender}
            onView={() => navigate('/summaries')}
          />
        ), { duration: 7000, toasterId: 'top-toaster' });
      } else {
        toast.error('Failed to generate summary');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error generating summary');
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div 
      onClick={markAsReadAndOpen}
      className={`py-4 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center group hover:bg-brand-offwhite/50 -mx-4 px-4 rounded-lg transition-colors cursor-pointer ${!isRead ? 'bg-brand-yellow/5' : ''}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-brand-navy truncate">{sender}</span>
          {important && <span className="px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 rounded-full">Important</span>}
          <span className="text-xs text-brand-navy/50 bg-brand-navy/5 px-2 py-0.5 rounded-md truncate">{account}</span>
        </div>
        <h4 className="font-medium text-brand-navy truncate">{subject}</h4>
        <p className="text-sm text-brand-navy/60 line-clamp-1 mt-0.5">{summary}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0 self-center">
        <span className="text-sm text-brand-navy/40 whitespace-nowrap">
          {time}
        </span>
        <button 
          onClick={handleSummarize}
          disabled={summarizing}
          className="text-xs bg-brand-yellow text-brand-navy px-3.5 py-1.5 rounded-lg font-bold hover:bg-brand-yellow/85 shadow-2xs hover:shadow-xs flex items-center gap-1.5 transition-all cursor-pointer opacity-90 group-hover:opacity-100 shrink-0 disabled:opacity-50"
          title="Generate AI summary for this email"
        >
          <Sparkles className={`w-3.5 h-3.5 text-brand-navy ${summarizing ? 'animate-spin' : ''}`} />
          <span>{summarizing ? 'Summarizing...' : 'Summarize'}</span>
        </button>
      </div>
    </div>
  )
}
