import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  Code2,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Hub' },
  { to: '/code-explainer', label: 'Code Explainer', icon: Code2, badge: '01' },
  { to: '/study-planner', label: 'Study Planner', icon: CalendarClock, badge: '02' },
  { to: '/notes-to-quiz', label: 'Notes to Quiz', icon: FileQuestion, badge: '03' },
  { to: '/team-tracker', label: 'Team Tracker', icon: CheckSquare, badge: '04' },
  { to: '/job-decoder', label: 'Job Decoder', icon: Briefcase, badge: '05' },
];

export const Layout: React.FC = () => {
  const { user, signOut, firebaseReady, signInWithGoogle } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentNav = NAV_ITEMS.find((n) => location.pathname.startsWith(n.to)) || NAV_ITEMS[0];

  const renderLinks = (onSelect?: () => void) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`
          }
        >
          <span className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </span>
          <span className="rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
            {badge}
          </span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Google 4-color top accent strip */}
      <div className="grid h-1 w-full grid-cols-4">
        <div className="bg-blue-500" />
        <div className="bg-rose-500" />
        <div className="bg-amber-400" />
        <div className="bg-emerald-500" />
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-4px)] max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-slate-900/40 p-4 lg:flex">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-emerald-500 text-white shadow-lg shadow-blue-500/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-base font-bold tracking-tight text-white">
                  Mumble AI
                </div>
                <div className="text-[11px] text-slate-400">One Workspace • 5 Tools</div>
              </div>
            </div>

            {renderLinks()}
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
              <div className="flex items-center gap-2.5">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-300">
                    {user?.displayName?.slice(0, 2).toUpperCase() || 'MA'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{user?.displayName}</p>
                  <p className="truncate text-[11px] text-slate-400">
                    {user?.isDemo ? 'Demo Sandbox Mode' : user?.email}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-1.5">
                {user?.isDemo && firebaseReady && (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="w-full rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                  >
                    Switch to Google Login
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Header */}
          <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-4 py-3 backdrop-blur lg:hidden">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-400" />
              <span className="font-display text-sm font-bold text-white">
                Mumble AI — {currentNav.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </header>

          {mobileOpen && (
            <div className="border-b border-slate-800 bg-slate-900 p-4 lg:hidden">
              {renderLinks(() => setMobileOpen(false))}
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-xs text-slate-400">{user?.displayName}</span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
