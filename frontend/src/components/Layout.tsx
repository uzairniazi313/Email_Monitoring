import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Toaster, toast } from 'sonner';
import EmailToast from './EmailToast';

export default function Layout() {
  useEffect(() => {
    const checkNewEmails = async () => {
      const activeToken = localStorage.getItem('token');
      if (!activeToken) return;

      try {
        const res = await fetch('http://localhost:5000/api/emails/sync', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${activeToken}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.newEmails && data.newEmails.length > 0) {
            data.newEmails.forEach((email: any) => {
              // Trigger desktop notification if allowed
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('New Email from ' + email.sender, {
                  body: email.subject + '\n' + email.summary,
                });
              }

              // Trigger in-app sonner toast
              toast.custom((t) => (
                <EmailToast 
                  id={t}
                  emailId={email.id}
                  recipient={email.recipient}
                  sender={email.sender}
                  senderEmail={email.senderEmail}
                  subject={email.subject}
                  summary={email.summary}
                  timeAgo="Just now"
                  gmailLink={email.gmailLink}
                />
              ), { duration: 8000, toasterId: 'bottom-toaster' });
            });
          }
        }
      } catch (err) {
        console.error('Background sync failed:', err);
      }
    };

    // Run immediately
    checkNewEmails();

    // Check for new emails every 30 seconds
    const interval = setInterval(checkNewEmails, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen bg-brand-offwhite">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8 relative">
        <Outlet />
      </main>
      <Toaster id="top-toaster" position="top-right" className="!w-[480px] max-w-[calc(100vw-32px)]" />
      <Toaster id="bottom-toaster" position="bottom-right" className="!w-[520px] max-w-[calc(100vw-32px)]" />
    </div>
  );
}
