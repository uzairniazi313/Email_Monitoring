import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  Sparkles,
  Settings,
  UsersRound,
  AtSign,
  ChevronLeft,
  ChevronRight,
  LogOut
} from 'lucide-react';
import logo from '../assets/logo.jpg';

export default function Sidebar() {
  const [user, setUser] = useState<any>(null);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    fetch('http://localhost:5000/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) setUser(data);
      })
      .catch(console.error);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const topLinks = [
    { name: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { name: 'Inbox', to: '/inbox', icon: Inbox },
    { name: 'Summaries', to: '/summaries', icon: Sparkles },
    { name: 'All Senders', to: '/senders', icon: UsersRound },
  ];

  const bottomLinks = [
    { name: 'Accounts', to: '/accounts', icon: AtSign },
    { name: 'Settings', to: '/settings', icon: Settings },
  ];

  return (
    <aside
      className={`${
        collapsed ? 'w-20' : 'w-64'
      } bg-brand-navy text-white flex flex-col shadow-xl select-none overflow-x-hidden transition-all duration-300 ease-in-out shrink-0 relative`}
    >
      {/* Brand Header */}
      <div className={`p-4 flex items-center ${collapsed ? 'flex-col gap-2 justify-center' : 'justify-between'} border-b border-white/10`}>
        <div
          onClick={() => navigate('/dashboard')}
          className={`flex items-center gap-3 cursor-pointer group rounded-xl ${collapsed ? 'justify-center p-1' : ''}`}
          title="MailMind AI - Dashboard"
        >
          <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 shadow-md">
            <img src={logo} alt="MailMind Logo" className="w-full h-full object-cover scale-[1.03]" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <h1 className="text-xl font-bold tracking-tight">MailMind <span className="text-brand-yellow">AI</span></h1>
            </div>
          )}
        </div>

        {/* Collapsible Toggle Button */}
        <button
          onClick={toggleCollapsed}
          type="button"
          className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Main Navigation Links */}
      <nav className={`flex-1 ${collapsed ? 'px-2' : 'px-4'} py-3 space-y-1.5 overflow-y-auto overflow-x-hidden`}>
        {!collapsed && (
          <p className="px-3 text-[10px] font-bold text-white/40 uppercase tracking-wider mb-2">Main</p>
        )}
        {topLinks.map((link) => (
          <NavLink
            key={link.name}
            to={link.to}
            title={collapsed ? link.name : undefined}
            className={({ isActive }) =>
              `macos-dock-item flex items-center ${
                collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-4 py-2.5'
              } rounded-xl text-sm font-medium group transition-colors ${
                isActive
                  ? 'bg-brand-yellow/15 text-brand-yellow font-semibold shadow-xs'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <link.icon size={collapsed ? 20 : 18} className="shrink-0 transition-transform duration-200 group-hover:text-brand-yellow" />
            {!collapsed && <span className="truncate">{link.name}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Preferences & Account Section */}
      <div className={`${collapsed ? 'p-2' : 'p-4'} border-t border-white/10 space-y-2 shrink-0`}>
        {!collapsed && (
          <p className="px-2 text-[10px] font-bold text-white/40 uppercase tracking-wider">Preferences</p>
        )}
        {bottomLinks.map((link) => (
          <NavLink
            key={link.name}
            to={link.to}
            title={collapsed ? link.name : undefined}
            className={({ isActive }) =>
              `macos-dock-item flex items-center ${
                collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-4 py-2.5'
              } rounded-xl text-sm font-medium group transition-colors ${
                isActive
                  ? 'bg-brand-yellow/15 text-brand-yellow font-semibold shadow-xs'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <link.icon size={collapsed ? 20 : 18} className="shrink-0 transition-transform duration-200 group-hover:text-brand-yellow" />
            {!collapsed && <span className="truncate">{link.name}</span>}
          </NavLink>
        ))}

        {user && (
          <div
            className={`pt-2 pb-2 ${
              collapsed ? 'px-0 justify-center' : 'px-3 justify-between'
            } rounded-xl bg-white/5 border border-white/5 flex items-center cursor-default mt-2`}
            title={collapsed ? `${user.name} (${user.email})` : undefined}
          >
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} min-w-0`}>
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover shrink-0 shadow-xs" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-brand-yellow/20 text-brand-yellow flex items-center justify-center font-bold text-xs shrink-0">
                  {user.name?.charAt(0) || 'U'}
                </div>
              )}
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                  <p className="text-[10px] text-white/50 truncate">{user.email}</p>
                </div>
              )}
            </div>
          </div>
        )}

        <button
          onClick={() => {
            localStorage.removeItem('token');
            window.location.href = '/login';
          }}
          type="button"
          title={collapsed ? "Sign Out" : undefined}
          className={`w-full ${
            collapsed ? 'py-2.5 px-0 justify-center' : 'py-2.5 px-4 justify-between'
          } bg-white/5 hover:bg-white/15 rounded-xl text-xs font-semibold text-gray-300 hover:text-white mt-2 cursor-pointer flex items-center group transition-colors`}
        >
          {collapsed ? (
            <LogOut size={16} className="text-gray-300 group-hover:text-white transition-colors" />
          ) : (
            <>
              <span>Sign Out</span>
              <span className="text-[10px] text-white/40 group-hover:text-white/70 transition-colors">Log out →</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

