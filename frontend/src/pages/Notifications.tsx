import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';

export default function Notifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/notifications/clear', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <header className="flex justify-between items-center mb-4 shrink-0">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">Notifications</h2>
          <p className="text-brand-navy/70 mt-1">Alerts about your account connections and important emails.</p>
        </div>
        {notifications.length > 0 && (
          <button 
            onClick={handleClearAll}
            className="text-brand-navy/60 hover:text-red-500 font-medium text-sm transition-colors"
          >
            Clear All
          </button>
        )}
      </header>

      <div className="bg-white rounded-xl shadow-sm border border-brand-navy/10 flex-1 overflow-hidden flex flex-col min-h-[500px]">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-brand-navy/50">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
             <div className="w-16 h-16 bg-brand-offwhite rounded-full flex items-center justify-center mx-auto mb-4 text-brand-navy/30">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <h3 className="text-xl font-medium text-brand-navy mb-2">You're all caught up!</h3>
            <p className="text-brand-navy/60 mb-6 max-w-md mx-auto">You don't have any new notifications at the moment.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-brand-navy/5">
            {notifications.map(notification => (
              <div 
                key={notification.id} 
                className={`p-5 flex gap-4 ${!notification.isRead ? 'bg-brand-offwhite/40' : 'bg-white'}`}
              >
                <div className={`w-2 h-2 mt-2 rounded-full flex-shrink-0 ${!notification.isRead ? 'bg-brand-yellow' : 'bg-transparent'}`}></div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`font-medium ${!notification.isRead ? 'text-brand-navy' : 'text-brand-navy/70'}`}>
                      {notification.title}
                    </h4>
                    <span className="text-xs text-brand-navy/40 whitespace-nowrap">
                      {new Date(notification.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-brand-navy/60 leading-relaxed mb-2">
                    {notification.message}
                  </p>
                  {!notification.isRead && (
                    <button 
                      onClick={() => handleMarkAsRead(notification.id)}
                      className="text-xs font-medium text-brand-yellow hover:text-brand-navy transition-colors"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
