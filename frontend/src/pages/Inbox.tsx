import React, { useState, useEffect, useMemo } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import SummaryAlertToast from '../components/SummaryAlertToast';
import { toast } from 'sonner';

export default function Inbox() {
  const navigate = useNavigate();
  const [emails, setEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'important'>('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      fetchEmails();
    }
  }, [token]);

  const fetchEmails = async () => {
    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch('http://localhost:5000/api/emails', {
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEmails(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    const activeToken = localStorage.getItem('token') || token;
    setSyncing(true);
    try {
      const res = await fetch('http://localhost:5000/api/emails/sync', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        await fetchEmails();
      } else {
        alert("Failed to sync emails. Make sure you have a connected account.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  const accounts = useMemo(() => {
    const unique = new Set<string>();
    emails.forEach(e => unique.add(e.gmailAccount.email));
    return Array.from(unique);
  }, [emails]);

  const markAsReadAndOpen = (email: any) => {
    navigate(`/inbox/${email.id}`);
  };

  const filteredEmails = useMemo(() => {
    return emails.filter(email => {
      const matchesSearch = !search || `${email.subject} ${email.sender} ${email.snippet}`.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'all' || (filter === 'unread' ? !email.isRead : email.isImportant);
      const matchesAccount = accountFilter === 'all' || email.gmailAccount.email === accountFilter;
      return matchesSearch && matchesFilter && matchesAccount;
    });
  }, [emails, search, filter, accountFilter]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <header className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">Inbox</h2>
          <p className="text-brand-navy/70 mt-1">Search and filter across all your monitored accounts.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => { setSearch(''); setFilter('all'); setAccountFilter('all'); }}
            className="border border-brand-navy/20 hover:bg-brand-navy/5 text-brand-navy font-medium py-2 px-4 rounded-lg transition-all flex items-center gap-2"
          >
            Clear Filters
          </button>
          <button 
            onClick={handleSync}
            disabled={syncing}
            className="bg-brand-navy hover:bg-brand-navy/90 disabled:opacity-50 text-white font-medium py-2 px-4 rounded-lg transition-all shadow-sm flex items-center gap-2"
          >
            <svg className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      </header>

      <div className="bg-white rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-brand-navy/10 flex-1 overflow-hidden flex flex-col min-h-[500px]">
        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-3 border-b border-brand-navy/10 p-4 bg-brand-offwhite/50">
          <div className="relative flex-1">
            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-navy/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Search sender, subject, or summary..." 
              className="w-full pl-9 pr-4 py-2 bg-white border border-brand-navy/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-yellow/50 transition-all"
            />
          </div>
          <div className="flex gap-2">
            <CustomSelect 
              value={accountFilter} 
              onChange={(val) => setAccountFilter(val)}
              options={[
                { value: 'all', label: 'All accounts' },
                ...accounts.map(acc => ({ value: acc, label: acc }))
              ]}
              className="w-48"
            />
            <div className="flex bg-white border border-brand-navy/10 rounded-lg p-1">
              {(['all', 'unread', 'important'] as const).map(item => (
                <button 
                  key={item} 
                  onClick={() => setFilter(item)}
                  className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-md transition-colors ${filter === item ? 'bg-brand-navy text-white' : 'text-brand-navy/60 hover:text-brand-navy hover:bg-brand-navy/5'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="px-4 py-2.5 border-b border-brand-navy/5 bg-brand-offwhite/30 text-[11px] font-medium uppercase tracking-wider text-brand-navy/50 flex justify-between">
          <span>{filteredEmails.length} Messages</span>
          <span>Sorted newest first</span>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center text-brand-navy/50">
            Loading your emails...
          </div>
        ) : filteredEmails.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
             <div className="w-16 h-16 bg-brand-offwhite rounded-full flex items-center justify-center mx-auto mb-4 text-brand-navy/30">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-xl font-medium text-brand-navy mb-2">Nothing matches that view</h3>
            <p className="text-brand-navy/60 mb-6 max-w-md mx-auto">Try another search or loosen your filters.</p>
            <button onClick={() => { setSearch(''); setFilter('all'); setAccountFilter('all'); }} className="text-sm font-semibold underline decoration-brand-yellow decoration-2 underline-offset-4">Reset filters</button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-brand-navy/10">
            {filteredEmails.map(email => (
              <div 
                key={email.id} 
                onClick={() => markAsReadAndOpen(email)}
                className={`p-4 flex gap-4 cursor-pointer group ${!email.isRead ? 'bg-brand-yellow/10' : 'bg-white'}`}
              >
                <div className="w-10 h-10 rounded-full bg-brand-navy/5 flex-shrink-0 flex items-center justify-center text-brand-navy font-bold shadow-sm">
                  {email.sender.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 truncate">
                      <span className={`truncate ${!email.isRead ? 'font-bold text-brand-navy' : 'font-medium text-brand-navy/80'}`}>
                        {email.sender}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-brand-navy/40 whitespace-nowrap flex-shrink-0 uppercase tracking-wider">
                      {new Date(email.receivedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className={`text-sm mb-1 truncate ${!email.isRead ? 'font-semibold text-brand-navy' : 'text-brand-navy/70'}`}>
                    {email.subject}
                  </h4>
                  <p className="text-xs text-brand-navy/50 line-clamp-1 pr-24 mb-1">
                    {email.snippet}
                  </p>
                  <p className="text-[11px] font-mono text-brand-navy/40 uppercase tracking-wider">
                    {email.gmailAccount.email}
                  </p>
                </div>
                <div className="flex-shrink-0 self-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        const res = await fetch('http://localhost:5000/api/summaries/generate', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                          body: JSON.stringify({ emailId: email.id })
                        });
                        if (res.ok) {
                          toast.custom((t) => (
                            <SummaryAlertToast
                              id={t}
                              subject={email.subject}
                              sender={email.sender}
                              onView={() => navigate('/summaries')}
                            />
                          ), { duration: 7000, toasterId: 'top-toaster' });
                        }
                      } catch(err) {}
                    }}
                    className="text-xs bg-brand-yellow text-brand-navy px-4 py-2 rounded-lg font-bold hover:bg-brand-yellow/80 shadow-sm flex items-center gap-1.5 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Summarize
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
