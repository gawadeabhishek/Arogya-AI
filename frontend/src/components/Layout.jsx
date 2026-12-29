import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarCheck2,
  ChevronDown,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace', roles: ['admin'] },
  { id: 'clinics', label: 'Clinics & Admin', icon: Building2, group: 'Portals', roles: ['admin'] },
  { id: 'doctor', label: 'Doctor Portal', icon: Stethoscope, group: 'Portals', roles: ['admin', 'doctor'] },
  { id: 'patient', label: 'Patient Portal', icon: Users, group: 'Portals', roles: ['admin', 'patient'] },
  { id: 'ai', label: 'Dual-Agent AI', icon: MessageSquareText, group: 'Intelligence', roles: ['admin', 'doctor', 'patient'] },
  { id: 'reminders', label: 'Day-4 Reminders', icon: CalendarCheck2, group: 'Intelligence', roles: ['admin', 'doctor'] },
  { id: 'exports', label: 'PDF & CSV Exports', icon: FileSpreadsheet, group: 'Intelligence', roles: ['admin', 'doctor', 'patient'] },
];

const PAGE_META = {
  overview: {
    title: 'Clinical Operations Overview',
    subtitle: 'Multi-clinic snapshot, urgent triage queue, and Day-4 follow-up status.',
  },
  clinics: {
    title: 'Clinic & Admin Portal',
    subtitle: 'Manage clinics, medical sections, doctor onboarding, and payout settlements.',
  },
  doctor: {
    title: 'Doctor Portal',
    subtitle: 'Review assigned patients, daily logs, AI morning briefings, and prescriptions.',
  },
  patient: {
    title: 'Patient Portal & Reports',
    subtitle: 'Daily health check-ins, prescription tracking, and separate PDF/CSV reports.',
  },
  ai: {
    title: 'Dual-Agent AI Workspace',
    subtitle: 'Doctor AI Agent (compliance & Hindi OCR) and Global AI Agent (triage & finance).',
  },
  reminders: {
    title: 'Automated Day-4 WhatsApp Reminders',
    subtitle: 'APScheduler daily job, personalized recovery checks, and patient reply logging.',
  },
  exports: {
    title: 'Data Exports (PDF & CSV)',
    subtitle: 'Download separate formatted PDF reports and spreadsheet-ready CSV files.',
  },
};

export function Layout({
  user,
  onLogout,
  activeTab,
  onTabChange,
  health,
  children,
  urgentCount = 0,
  reminderDueCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const meta = PAGE_META[activeTab] || PAGE_META.overview;
  const role = user?.role || 'patient';
  const visibleNav = NAV_ITEMS.filter((n) => n.roles.includes(role));
  const groups = ['Workspace', 'Portals', 'Intelligence'].filter((g) =>
    visibleNav.some((n) => n.group === g)
  );

  const initials = (user?.name || 'AA')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Top-Left Profile & Logout Dropdown */}
      <div className="px-3.5 py-3 border-b border-slate-100 relative" ref={profileMenuRef}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="flex-1 min-w-0 flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-50 transition-colors text-left"
          >
            <div className="h-9 w-9 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold text-slate-900 truncate leading-tight">
                {user?.name || 'ArogyaAI User'}
              </div>
              <div className="text-[11px] font-medium text-slate-500 capitalize truncate leading-tight mt-0.5">
                {role} · ArogyaAI
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                profileMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {profileMenuOpen && (
          <div className="absolute left-3.5 right-3.5 top-full mt-1.5 z-50 rounded-xl bg-white border border-slate-200 shadow-elevated p-1.5 space-y-1">
            <div className="px-2.5 py-2 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-900 truncate">{user?.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
              <div className="text-[10.5px] font-medium text-brand-700 capitalize mt-0.5">
                Role: {role}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              {group}
            </div>
            <div className="space-y-0.5">
              {visibleNav
                .filter((n) => n.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const badgeCount =
                    item.id === 'doctor'
                      ? urgentCount
                      : item.id === 'reminders'
                      ? reminderDueCount
                      : 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onTabChange(item.id);
                        setMobileOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-brand-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                            item.id === 'doctor'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[254px] shrink-0 bg-white border-r border-slate-200/80 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[82vw] bg-white h-full shadow-elevated">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[17px] font-bold text-slate-900 truncate leading-tight">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                health?.database?.connected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-amber-50 text-amber-800 border-amber-200/80'
              }`}
              title={
                health?.database?.connected
                  ? `Connected to MongoDB (${health.database.database})`
                  : 'MongoDB not reachable — running in temporary in-memory fallback mode'
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  health?.database?.connected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {health?.database?.connected
                ? `MongoDB · ${health.database.database}`
                : 'MongoDB Pending (Fallback)'}
            </span>
            <div
              className="h-8 w-8 rounded-full bg-brand-600 text-white text-xs font-semibold flex items-center justify-center"
              title={`${user?.name} (${role})`}
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
