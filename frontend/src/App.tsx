import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import Inbox from './pages/Inbox';
import Summaries from './pages/Summaries';
import Accounts from './pages/Accounts';
import Senders from './pages/Senders';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import Login from './pages/Login';
import MailDetail from './pages/MailDetail';
import NotFound from './pages/NotFound';

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem('token', urlToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      setReady(true);
      return;
    }

    const token = localStorage.getItem('token');
    if (token) {
      setReady(true);
      return;
    }

    // Auto-restore session from local backend
    fetch('http://localhost:5000/api/auth/session')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.token) {
          localStorage.setItem('token', data.token);
        }
      })
      .catch(console.error)
      .finally(() => {
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-brand-offwhite text-brand-navy">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium">Loading MailMind AI...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthBootstrap>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Overview />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="inbox/:id" element={<MailDetail />} />
            <Route path="senders" element={<Senders />} />
            <Route path="summaries" element={<Summaries />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="settings" element={<Settings />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthBootstrap>
    </BrowserRouter>
  );
}