import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';

export default function Accounts() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = new URLSearchParams(window.location.search).get('token') || localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      fetchAccounts();
    }
  }, [token]);

  const fetchAccounts = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/accounts', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = () => {
    // We pass token in query so the backend knows who is initiating the OAuth
    window.location.href = `http://localhost:5000/api/accounts/google/start?token=${token}`;
  };

  const handleDisconnect = async (id: string) => {
    try {
      await fetch(`http://localhost:5000/api/accounts/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setAccounts(accounts.filter(a => a.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">Connected Accounts</h2>
          <p className="text-brand-navy/70 mt-1">Manage the Gmail accounts you want MailMind AI to monitor.</p>
        </div>
        <button 
          onClick={handleConnect}
          className="bg-brand-navy hover:bg-brand-navy/90 text-white font-medium py-2 px-4 rounded-lg transition-all shadow-sm flex items-center gap-2"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
          Connect Account
        </button>
      </header>

      {loading ? (
        <div className="text-center p-10 text-brand-navy/50">Loading accounts...</div>
      ) : accounts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-brand-navy/10 p-10 text-center">
          <div className="w-16 h-16 bg-brand-offwhite rounded-full flex items-center justify-center mx-auto mb-4 text-brand-navy/30">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-brand-navy mb-2">No accounts connected</h3>
          <p className="text-brand-navy/60 mb-6 max-w-md mx-auto">Connect a Gmail account to start receiving AI summaries and managing your inbox more effectively.</p>
          <button 
            onClick={handleConnect}
            className="bg-brand-yellow hover:bg-brand-yellow/90 text-brand-navy font-medium py-2 px-6 rounded-lg transition-all shadow-sm"
          >
            Connect your first account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map(account => (
            <div key={account.id} className="account-card bg-white rounded-xl shadow-sm border border-brand-navy/10 p-6 flex flex-col h-full relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-offwhite flex items-center justify-center text-brand-navy font-bold shadow-inner">
                    {account.displayName ? account.displayName.charAt(0).toUpperCase() : account.email.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-semibold text-brand-navy">{account.displayName || 'Gmail User'}</h4>
                    <p className="text-sm text-brand-navy/60">{account.email}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-md flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                  Active
                </span>
              </div>
              
              <div className="mt-auto pt-4 border-t border-brand-navy/5 flex justify-between items-center">
                <span className="text-xs text-brand-navy/40">Last synced: Just now</span>
                <button 
                  onClick={() => handleDisconnect(account.id)}
                  className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded transition-colors"
                >
                  Disconnect
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
