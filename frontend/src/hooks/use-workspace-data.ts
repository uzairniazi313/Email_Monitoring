import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

export interface EmailAccount {
  id: string;
  email: string;
  provider: 'gmail' | 'outlook';
  label: string;
  isActive: boolean;
  isMonitoring: boolean;
  unreadCount: number;
  lastSyncAt?: string;
}

export interface Email {
  id: string;
  accountId: string;
  accountEmail: string;
  sender: string;
  senderEmail: string;
  subject: string;
  preview: string;
  body: string;
  summary: string;
  receivedAt: string;
  isRead: boolean;
  isImportant: boolean;
}

export interface Notification {
  id: string;
  accountEmail: string;
  sender: string;
  subject: string;
  summary: string;
  createdAt: string;
  isRead: boolean;
}

export interface Summary {
  id: string;
  emailId: string;
  accountEmail: string;
  subject: string;
  summary: string;
  createdAt: string;
}

export interface Dashboard {
  connectedAccounts: EmailAccount[];
  activeAccountId: string;
  unreadEmails: number;
  todaysEmails: number;
  monitoringHealthy: boolean;
  notifications: Notification[];
  summaries: Summary[];
}

export function useWorkspaceData() {
  const token = localStorage.getItem('token');
  const queryClient = useQueryClient();

  const fetcher = async (url: string) => {
    const res = await fetch(`http://localhost:5000${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('API Error');
    return res.json();
  };

  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => fetcher('/api/dashboard'),
    enabled: !!token
  });

  const emailsQuery = useQuery({
    queryKey: ['emails'],
    queryFn: () => fetcher('/api/emails'),
    enabled: !!token
  });

  const accountsQuery = useQuery({
    queryKey: ['accounts'],
    queryFn: () => fetcher('/api/accounts'),
    enabled: !!token
  });

  const connect = useMutation({ mutationFn: async () => {} });
  const activate = useMutation({ mutationFn: async () => {} });
  const disconnect = useMutation({ mutationFn: async () => {} });
  const markRead = useMutation({ mutationFn: async () => {} });

  const loading = dashboardQuery.isLoading || emailsQuery.isLoading || accountsQuery.isLoading;
  const error = dashboardQuery.isError || emailsQuery.isError || accountsQuery.isError;

  // Map real backend data to the UI format expected by the Replit theme
  const rawAccounts = accountsQuery.data?.accounts || [];
  const accounts: EmailAccount[] = rawAccounts.map((a: any) => ({
    id: a.id,
    email: a.email,
    provider: 'gmail',
    label: a.email.split('@')[0],
    isActive: true,
    isMonitoring: a.status === 'active',
    unreadCount: 0, // We can calculate this from emails if needed
    lastSyncAt: new Date().toISOString()
  }));

  const rawEmails = emailsQuery.data || [];
  const emails: Email[] = rawEmails.map((e: any) => ({
    id: e.id,
    accountId: e.gmailAccountId,
    accountEmail: e.gmailAccount?.email || 'Unknown',
    sender: e.sender,
    senderEmail: e.sender,
    subject: e.subject,
    preview: e.snippet,
    body: e.snippet,
    summary: e.summary?.content || '',
    receivedAt: e.receivedAt,
    isRead: e.isRead,
    isImportant: e.isImportant
  }));

  // Create notifications from recent emails (demo behavior)
  const notifications: Notification[] = emails.slice(0, 5).map(e => ({
    id: `notif-${e.id}`,
    accountEmail: e.accountEmail,
    sender: e.sender,
    subject: e.subject,
    summary: e.summary,
    createdAt: e.receivedAt,
    isRead: e.isRead
  }));

  const summaries: Summary[] = emails.filter(e => e.summary).map(e => ({
    id: `sum-${e.id}`,
    emailId: e.id,
    accountEmail: e.accountEmail,
    subject: e.subject,
    summary: e.summary,
    createdAt: e.receivedAt
  }));

  const dashboard: Dashboard = {
    connectedAccounts: accounts,
    activeAccountId: accounts[0]?.id || '',
    unreadEmails: dashboardQuery.data?.stats?.unreadEmails || 0,
    todaysEmails: dashboardQuery.data?.stats?.todaysEmails || 0,
    monitoringHealthy: true,
    notifications,
    summaries
  };

  return useMemo(() => ({
    dashboard,
    accounts,
    emails,
    notifications,
    summaries,
    demo: false,
    loading,
    error,
    connect,
    activate,
    disconnect,
    markRead
  }), [dashboard, accounts, emails, notifications, summaries, loading, error]);
}

export type WorkspaceData = ReturnType<typeof useWorkspaceData>;