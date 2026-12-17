import React, { useState, useEffect, useMemo } from 'react';
import { Navigate } from 'react-router-dom';

export default function Senders() {
  const [emails, setEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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

  const toggleSenderImportant = async (sender: string, currentStatus: boolean) => {
    const activeToken = localStorage.getItem('token') || token;
    const newStatus = !currentStatus;
    
    setEmails(prev => prev.map(em => em.sender === sender ? { ...em, isImportant: newStatus } : em));

    try {
      const res = await fetch(`http://localhost:5000/api/emails/senders/important`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify({ sender, isImportant: newStatus })
      });
      if (!res.ok) throw new Error('Failed');
    } catch (err) {
      setEmails(prev => prev.map(em => em.sender === sender ? { ...em, isImportant: currentStatus } : em));
      console.error(err);
    }
  };

  const senders = useMemo(() => {
    const senderCounts: Record<string, { count: number, latestSubject: string, importantCount: number }> = {};
    emails.forEach(email => {
      if (!senderCounts[email.sender]) {
        senderCounts[email.sender] = { count: 1, latestSubject: email.subject, importantCount: email.isImportant ? 1 : 0 };
      } else {
        senderCounts[email.sender].count += 1;
        if (email.isImportant) senderCounts[email.sender].importantCount += 1;
      }
    });

    return Object.entries(senderCounts)
      .map(([sender, info]) => ({ 
        sender, 
        count: info.count,
        latestSubject: info.latestSubject,
        hasImportant: info.importantCount === info.count
      }))
      .filter(item => item.sender.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.count - a.count);
  }, [emails, search]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <header className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">All Senders</h2>
          <p className="text-brand-navy/70 mt-1">A complete list of everyone who has emailed you.</p>
        </div>
      </header>

      <div className="bg-white rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-brand-navy/10 flex-1 overflow-hidden flex flex-col min-h-[500px]">
        <div className="border-b border-brand-navy/10 p-4 bg-brand-offwhite/50">
          <div className="relative">
            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-navy/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Search senders..." 
              className="w-full pl-9 pr-4 py-2 bg-white border border-brand-navy/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-yellow/50 transition-all"
            />
          </div>
        </div>
        <div className="px-4 py-2.5 border-b border-brand-navy/5 bg-brand-offwhite/30 text-[11px] font-medium uppercase tracking-wider text-brand-navy/50 flex justify-between">
          <span>{senders.length} Unique Senders</span>
          <span>Sorted by email volume</span>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center text-brand-navy/50">
            Loading senders...
          </div>
        ) : senders.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <h3 className="text-xl font-medium text-brand-navy mb-2">No senders found</h3>
            <p className="text-brand-navy/60">Try clearing your search or wait for new emails to sync.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-brand-navy/10">
            {senders.map((item, index) => (
              <div key={index} className="p-4 hover:bg-brand-offwhite/30 transition-colors flex gap-4 items-center">
                <div className="w-10 h-10 rounded-full bg-brand-navy/5 flex-shrink-0 flex items-center justify-center text-brand-navy font-bold shadow-sm">
                  {item.sender.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-brand-navy truncate text-sm">
                    {item.sender}
                  </h4>
                  <p className="text-xs text-brand-navy/50 truncate mt-0.5">
                    Latest: {item.latestSubject}
                  </p>
                </div>
                <div className="flex-shrink-0 bg-brand-yellow/10 text-brand-yellow font-bold text-xs px-3 py-1 rounded-full">
                  {item.count} {item.count === 1 ? 'email' : 'emails'}
                </div>
                <button 
                  onClick={() => toggleSenderImportant(item.sender, item.hasImportant)}
                  className="focus:outline-none ml-2"
                >
                  <svg className={`w-5 h-5 transition-colors ${item.hasImportant ? 'text-brand-yellow fill-current' : 'text-brand-navy/30 hover:text-brand-yellow fill-transparent'}`} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
