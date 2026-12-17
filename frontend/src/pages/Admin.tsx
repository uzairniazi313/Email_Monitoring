import React, { useState, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  AtSign,
  Mail,
  Sparkles,
  Activity,
  Server,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Database,
  Cpu,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import NotFound from './NotFound';

export default function Admin() {
  const token = localStorage.getItem('token');
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'accounts' | 'system'>('overview');
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'user'>('all');
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (token) {
      loadAdminData();
    }
  }, [token]);

  const loadAdminData = async () => {
    const activeToken = localStorage.getItem('token') || token;
    setRefreshing(true);
    try {
      const [statsRes, usersRes, accountsRes] = await Promise.all([
        fetch('http://localhost:5000/api/admin/stats', {
          headers: { Authorization: `Bearer ${activeToken}` }
        }),
        fetch('http://localhost:5000/api/admin/users', {
          headers: { Authorization: `Bearer ${activeToken}` }
        }),
        fetch('http://localhost:5000/api/admin/accounts', {
          headers: { Authorization: `Bearer ${activeToken}` }
        })
      ]);

      if (statsRes.status === 403 || usersRes.status === 403) {
        setUnauthorized(true);
        return;
      }

      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (accountsRes.ok) setAccounts(await accountsRes.json());
    } catch (err) {
      console.error('Failed to load admin data:', err);
      toast.error('Failed to load admin dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleUpdateRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to change this user's role to "${newRole.toUpperCase()}"?`)) return;

    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`User role changed to ${newRole}`);
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      } else {
        toast.error(data.error || 'Failed to update role');
      }
    } catch (err) {
      toast.error('Network error while updating role');
    }
  };

  const handleUpdateStatus = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`Are you sure you want to ${newStatus === 'suspended' ? 'SUSPEND' : 'ACTIVATE'} this user?`)) return;

    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`User status changed to ${newStatus}`);
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: newStatus } : u));
      } else {
        toast.error(data.error || 'Failed to update status');
      }
    } catch (err) {
      toast.error('Network error while updating status');
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`WARNING: Are you sure you want to PERMANENTLY delete user "${userName}"? All their connected accounts and emails will be removed.`)) return;

    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('User deleted successfully');
        setUsers(prev => prev.filter(u => u.id !== userId));
      } else {
        toast.error(data.error || 'Failed to delete user');
      }
    } catch (err) {
      toast.error('Network error while deleting user');
    }
  };

  const handleGlobalSync = async () => {
    const activeToken = localStorage.getItem('token') || token;
    toast.info('Starting global mailbox synchronization...');
    try {
      const res = await fetch('http://localhost:5000/api/emails/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (res.ok) {
        toast.success('Global sync completed successfully');
        loadAdminData();
      } else {
        toast.error('Sync failed');
      }
    } catch {
      toast.error('Failed to trigger sync');
    }
  };

  if (!token || unauthorized) {
    return <NotFound message="The requested URL '/admin' was not found on this server." />;
  }

  const filteredUsers = users.filter(u => {
    const matchesSearch = (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                          (u.email || '').toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 flex flex-col h-full">
      {/* Top Header */}
      <header className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-3xl font-bold tracking-tight text-brand-navy flex items-center gap-2">
              <ShieldCheck className="w-8 h-8 text-brand-yellow" />
              Admin Console
            </h2>
            <span className="bg-brand-navy text-brand-yellow text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-brand-yellow/30 shadow-xs">
              Commercial Edition
            </span>
          </div>
          <p className="text-brand-navy/70 text-sm mt-1">
            Global SaaS controls, user governance, connected accounts, and system telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAdminData}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-brand-navy/10 rounded-lg text-xs font-semibold text-brand-navy hover:bg-brand-navy/5 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleGlobalSync}
            className="flex items-center gap-1.5 px-4 py-2 bg-brand-navy hover:bg-brand-navy/90 text-brand-yellow rounded-lg text-xs font-semibold transition-all shadow-sm hover:shadow cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" />
            Global Sync
          </button>
        </div>
      </header>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div className="bg-white p-5 rounded-xl border border-brand-navy/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-navy/50">Total Users</p>
            <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.metrics?.totalUsers ?? '—'}</p>
            <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3" /> {stats?.metrics?.activeUsers ?? 0} active accounts
            </span>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-brand-navy/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-navy/50">Gmail Accounts</p>
            <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.metrics?.totalAccounts ?? '—'}</p>
            <span className="text-[11px] font-medium text-blue-600 flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3" /> {stats?.metrics?.activeAccounts ?? 0} active syncs
            </span>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-brand-yellow rounded-xl flex items-center justify-center">
            <AtSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-brand-navy/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-navy/50">Emails Processed</p>
            <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.metrics?.totalEmails ?? '—'}</p>
            <span className="text-[11px] font-medium text-brand-navy/60 mt-0.5 block">
              Across all mailboxes
            </span>
          </div>
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
            <Mail className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-brand-navy/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-navy/50">AI Summaries</p>
            <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.metrics?.totalSummaries ?? '—'}</p>
            <span className="text-[11px] font-medium text-purple-600 mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {stats?.metrics?.aiCoveragePercent ?? 0}% coverage rate
            </span>
          </div>
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-brand-navy/10 shrink-0 gap-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'overview'
              ? 'text-brand-navy border-b-2 border-brand-yellow'
              : 'text-brand-navy/50 hover:text-brand-navy'
          }`}
        >
          <Activity className="w-4 h-4" />
          Overview & Telemetry
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'users'
              ? 'text-brand-navy border-b-2 border-brand-yellow'
              : 'text-brand-navy/50 hover:text-brand-navy'
          }`}
        >
          <Users className="w-4 h-4" />
          User Directory ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('accounts')}
          className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'accounts'
              ? 'text-brand-navy border-b-2 border-brand-yellow'
              : 'text-brand-navy/50 hover:text-brand-navy'
          }`}
        >
          <AtSign className="w-4 h-4" />
          Connected Accounts ({accounts.length})
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`pb-3 text-sm font-semibold transition-all relative flex items-center gap-2 cursor-pointer ${
            activeTab === 'system'
              ? 'text-brand-navy border-b-2 border-brand-yellow'
              : 'text-brand-navy/50 hover:text-brand-navy'
          }`}
        >
          <Server className="w-4 h-4" />
          System Health
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="bg-white rounded-xl shadow-sm border border-brand-navy/10 flex-1 overflow-hidden flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-brand-navy/50 text-sm">
            Loading admin telemetry...
          </div>
        ) : activeTab === 'overview' ? (
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Users Widget */}
              <div className="border border-brand-navy/10 rounded-xl p-5 bg-brand-offwhite/20">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-brand-navy text-sm flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    Recently Registered Users
                  </h3>
                  <button
                    onClick={() => setActiveTab('users')}
                    className="text-xs text-brand-navy/60 hover:text-brand-navy font-medium underline"
                  >
                    View All
                  </button>
                </div>
                <div className="space-y-3">
                  {stats?.recentUsers?.map((u: any) => (
                    <div key={u.id} className="bg-white p-3 rounded-lg border border-brand-navy/5 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        {u.avatar ? (
                          <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-brand-navy text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {u.name?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-brand-navy truncate">{u.name}</p>
                          <p className="text-[11px] text-brand-navy/60 truncate">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          u.role === 'admin' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {u.role}
                        </span>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                          u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {u.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent AI Summaries Feed */}
              <div className="border border-brand-navy/10 rounded-xl p-5 bg-brand-offwhite/20">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-brand-navy text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Latest AI Summaries Processed
                  </h3>
                  <span className="text-xs text-brand-navy/50 font-medium">Live Feed</span>
                </div>
                <div className="space-y-3">
                  {stats?.recentSummaries?.map((s: any) => (
                    <div key={s.id} className="bg-white p-3 rounded-lg border border-brand-navy/5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-xs text-brand-navy truncate flex-1">
                          {s.email?.subject || '(No Subject)'}
                        </p>
                        <span className="text-[10px] font-medium text-brand-navy/40 shrink-0">
                          {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-brand-navy/70 line-clamp-2 leading-relaxed">
                        {s.summary}
                      </p>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-brand-navy/50 border-t border-brand-navy/5">
                        <span>From: {s.email?.sender?.split('<')[0]}</span>
                        <span className="font-medium text-brand-navy/70">User: {s.email?.gmailAccount?.user?.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Platform Telemetry Bar */}
            <div className="bg-brand-navy text-white p-5 rounded-xl flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-brand-yellow">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">MailMind Engine v{stats?.systemInfo?.version}</h4>
                  <p className="text-xs text-white/60">Node {stats?.systemInfo?.nodeVersion} • {stats?.systemInfo?.environment} mode</p>
                </div>
              </div>
              <div className="flex items-center gap-6 text-xs text-white/80">
                <div>
                  <span className="text-white/40 block text-[10px] uppercase">Uptime</span>
                  <span className="font-bold">{Math.floor((stats?.systemInfo?.uptimeSeconds || 0) / 60)} minutes</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px] uppercase">RAM RSS</span>
                  <span className="font-bold">{stats?.systemInfo?.memoryRssMb} MB</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px] uppercase">Database</span>
                  <span className="font-bold text-emerald-400">{stats?.systemInfo?.database}</span>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'users' ? (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Search and Filters Bar */}
            <div className="p-4 border-b border-brand-navy/10 flex flex-col sm:flex-row items-center justify-between gap-3 bg-brand-offwhite/10 shrink-0">
              <div className="relative flex-1 w-full sm:max-w-md">
                <Search className="w-4 h-4 text-brand-navy/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-white border border-brand-navy/15 rounded-lg text-xs text-brand-navy focus:outline-none focus:border-brand-navy"
                />
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <span className="text-xs text-brand-navy/60 font-medium">Filter Role:</span>
                <div className="relative" ref={roleDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsRoleDropdownOpen(prev => !prev)}
                    className="macos-dropdown-btn bg-white border border-brand-navy/20 hover:border-brand-navy/40 rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-navy flex items-center gap-2 transition-all shadow-xs cursor-pointer focus:outline-none min-w-[125px] justify-between"
                  >
                    <span>
                      {roleFilter === 'admin' ? 'Admins Only' : roleFilter === 'user' ? 'Users Only' : 'All Roles'}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-brand-navy/70 transition-transform duration-200 ${isRoleDropdownOpen ? 'rotate-180 text-brand-navy' : ''}`} />
                  </button>

                  {isRoleDropdownOpen && (
                    <div className="absolute right-0 mt-1.5 w-36 bg-brand-navy text-white rounded-xl shadow-xl border border-white/10 p-1.5 overflow-hidden z-30">
                      {[
                        { value: 'all', label: 'All Roles' },
                        { value: 'admin', label: 'Admins Only' },
                        { value: 'user', label: 'Users Only' }
                      ].map((option) => {
                        const isSelected = roleFilter === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setRoleFilter(option.value as any);
                              setIsRoleDropdownOpen(false);
                            }}
                            className={`macos-dropdown-option w-full text-left px-3 py-2 text-xs font-medium rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-brand-yellow/20 text-brand-yellow font-bold'
                                : 'text-gray-200 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span>{option.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-brand-yellow shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Users Table */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-brand-navy/5 text-[11px] font-bold text-brand-navy/60 uppercase tracking-wider sticky top-0 border-b border-brand-navy/10 z-10">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Accounts</th>
                    <th className="py-3 px-4">Emails</th>
                    <th className="py-3 px-4">Summaries</th>
                    <th className="py-3 px-4">Joined Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-navy/5 text-xs">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-brand-navy/40 font-medium">
                        No users match your criteria
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-brand-offwhite/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {u.avatar ? (
                              <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-brand-navy text-white flex items-center justify-center font-bold text-xs shrink-0">
                                {u.name?.charAt(0) || 'U'}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-brand-navy truncate">{u.name}</p>
                              <p className="text-[11px] text-brand-navy/60 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            u.role === 'admin'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {u.role}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            u.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {u.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-brand-navy">
                          {u.connectedAccountsCount}
                        </td>

                        <td className="py-3.5 px-4 text-brand-navy/70">
                          {u.totalEmailsCount}
                        </td>

                        <td className="py-3.5 px-4 text-brand-navy/70">
                          {u.totalSummariesCount}
                        </td>

                        <td className="py-3.5 px-4 text-brand-navy/50 text-[11px]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Role Switch */}
                            <button
                              onClick={() => handleUpdateRole(u.id, u.role)}
                              className={`p-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                                u.role === 'admin'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                  : 'bg-white text-brand-navy/70 border-brand-navy/15 hover:bg-brand-navy/5'
                              }`}
                              title={u.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                            >
                              {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                            </button>

                            {/* Suspend / Activate */}
                            <button
                              onClick={() => handleUpdateStatus(u.id, u.status)}
                              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                u.status === 'active'
                                  ? 'text-amber-600 hover:bg-amber-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={u.status === 'active' ? 'Suspend User' : 'Activate User'}
                            >
                              {u.status === 'active' ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete User Permanently"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'accounts' ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-base font-bold text-brand-navy">Connected Mailbox Directory</h3>
                <p className="text-xs text-brand-navy/60">Global audit of all Google OAuth credentials connected across the platform.</p>
              </div>
              <span className="text-xs font-semibold text-brand-navy/70 bg-brand-navy/5 px-3 py-1 rounded-lg border border-brand-navy/10">
                Total Mailboxes: {accounts.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts.map(acc => (
                <div key={acc.id} className="bg-brand-offwhite/20 border border-brand-navy/10 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0">
                          <AtSign className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-xs text-brand-navy truncate">{acc.email}</h4>
                          <p className="text-[11px] text-brand-navy/60 truncate">Owner: {acc.user?.name} ({acc.user?.email})</p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        acc.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {acc.status}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-brand-navy/5 text-xs grid grid-cols-2 gap-2 mt-3">
                      <div>
                        <span className="text-[10px] text-brand-navy/50 uppercase block">Total Emails Synced</span>
                        <span className="font-bold text-brand-navy">{acc._count?.emails ?? 0}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-brand-navy/50 uppercase block">Last Synced At</span>
                        <span className="font-medium text-brand-navy/70">
                          {acc.lastSyncAt ? new Date(acc.lastSyncAt).toLocaleTimeString() : 'Never'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-brand-navy/5 flex items-center justify-between text-[11px] text-brand-navy/50">
                    <span>Provider: Google OAuth 2.0</span>
                    <span>Account ID: {acc.id.substring(0, 8)}...</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-brand-navy mb-1">System Health & Telemetry</h3>
              <p className="text-xs text-brand-navy/60">Real-time status of backend infrastructure, database engines, and runtime parameters.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-brand-navy/10 rounded-xl p-4 bg-brand-offwhite/20">
                <div className="flex items-center gap-2.5 text-brand-navy font-semibold text-xs mb-3">
                  <Database className="w-4 h-4 text-emerald-600" />
                  Database Engine
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Engine:</span>
                    <span className="font-bold text-brand-navy">SQLite Local</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Status:</span>
                    <span className="font-bold text-emerald-600">Online & Connected</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>ORM:</span>
                    <span className="font-bold text-brand-navy">Prisma v6</span>
                  </div>
                </div>
              </div>

              <div className="border border-brand-navy/10 rounded-xl p-4 bg-brand-offwhite/20">
                <div className="flex items-center gap-2.5 text-brand-navy font-semibold text-xs mb-3">
                  <Cpu className="w-4 h-4 text-blue-600" />
                  Runtime Environment
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Node Version:</span>
                    <span className="font-bold text-brand-navy">{stats?.systemInfo?.nodeVersion}</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Process Uptime:</span>
                    <span className="font-bold text-brand-navy">{Math.floor((stats?.systemInfo?.uptimeSeconds || 0) / 60)} min</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Memory RSS:</span>
                    <span className="font-bold text-brand-navy">{stats?.systemInfo?.memoryRssMb} MB</span>
                  </div>
                </div>
              </div>

              <div className="border border-brand-navy/10 rounded-xl p-4 bg-brand-offwhite/20">
                <div className="flex items-center gap-2.5 text-brand-navy font-semibold text-xs mb-3">
                  <Clock className="w-4 h-4 text-purple-600" />
                  API & Sync Gateway
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Polling Cycle:</span>
                    <span className="font-bold text-brand-navy">Every 30s</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>OAuth Provider:</span>
                    <span className="font-bold text-brand-navy">Google APIs</span>
                  </div>
                  <div className="flex justify-between text-brand-navy/70">
                    <span>Security:</span>
                    <span className="font-bold text-emerald-600">JWT + RBAC</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Commercial Deployment Note</p>
                <p className="mt-0.5 text-amber-800/90 leading-relaxed">
                  MailMind AI is configured with full role-based administrative authorization. Non-admin accounts attempting to query administrative endpoints receive an immediate 403 Forbidden denial.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
