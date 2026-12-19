import {
  Code2,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppView, SubjectItem, UserProfile } from '../types';

const IMG_AMC_THUMB = '/assets/aistudio/Screenshot__13__d9fa10cd.png';

interface SideNavProps {
  view: AppView;
  user: UserProfile | null;
  subjects: SubjectItem[];
  onNavigate: (view: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => void;
  onSignOut: () => void;
}

const DEFAULT_DOT_COLORS = ['#2563EB', '#08482D', '#6D28D9', '#0284C7', '#D97706', '#DB2777'];

export function SideNav({ view, user, subjects, onNavigate, onSignOut }: SideNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (next: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => {
    setMobileOpen(false);
    onNavigate(next, opts);
  };

  const navItems: {
    id: string;
    label: string;
    icon: typeof Home;
    active: boolean;
    iconBg: string;
    onClick: () => void;
  }[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: view === 'landing',
      iconBg: 'bg-[#dae7c7] text-[#08482d]',
      onClick: () => handleNav('landing'),
    },
    {
      id: 'workspace',
      label: user ? (user.role === 'teacher' ? 'Faculty Console' : 'Student Dashboard') : 'Start Quiz',
      icon: user?.role === 'teacher' ? ShieldCheck : LayoutDashboard,
      active: view === 'student' || view === 'teacher' || view === 'result',
      iconBg: 'bg-[#dbeafe] text-[#1d4ed8]',
      onClick: () =>
        handleNav(user ? (user.role === 'teacher' ? 'teacher' : 'student') : 'auth', {
          authRole: user?.role === 'teacher' ? 'teacher' : 'student',
        }),
    },
    {
      id: 'leaderboard',
      label: 'Leaderboard',
      icon: Trophy,
      active: view === 'leaderboard',
      iconBg: 'bg-[#fef3c7] text-[#b45309]',
      onClick: () => handleNav('leaderboard'),
    },
    {
      id: 'blueprint',
      label: 'Java / MySQL Pack',
      icon: Code2,
      active: view === 'blueprint',
      iconBg: 'bg-[#ede9fe] text-[#6d28d9]',
      onClick: () => handleNav('blueprint'),
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white/95 backdrop-blur-md border-r border-[#dce4df]">
      <div className="p-4 space-y-5 overflow-y-auto">
        {/* Brand header with AMC campus photo badge */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="w-full text-left group rounded-[18px] overflow-hidden border border-[#dce4df] bg-[#f5f8f2] hover:border-[#08482d]/40 transition-colors cursor-pointer"
        >
          <div className="relative h-20 w-full overflow-hidden bg-[#08482d]">
            <img
              src={IMG_AMC_THUMB}
              alt="AMC Engineering College"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[46%_44%] scale-[1.08] group-hover:scale-[1.12] transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08482d]/90 via-[#08482d]/35 to-transparent flex items-end p-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#dae7c7] text-[#08482d] shrink-0">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div>
                  <div className="font-display-condensed text-base font-black leading-none text-white tracking-tight">
                    Quiz Master
                  </div>
                  <div className="text-[10px] font-medium text-[#dae7c7] mt-0.5">AMC Engineering College</div>
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Primary Menu */}
        <nav aria-label="Main menu" className="space-y-1.5">
          <div className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b] mb-2">
            Menu
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                  item.active
                    ? 'bg-[#08482d] text-white shadow-[0_8px_20px_-10px_rgba(8,72,45,0.65)]'
                    : 'text-[#334155] hover:bg-[#f0f5ef] hover:text-[#08482d]'
                }`}
              >
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 transition-colors ${
                    item.active ? 'bg-white/20 text-[#dae7c7]' : item.iconBg
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Colorful Subject Quick-Jump */}
        {subjects.length > 0 && (
          <div className="pt-3 border-t border-[#e5ebe7]">
            <div className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b] mb-2">
              Subjects
            </div>
            <div className="space-y-1">
              {subjects.slice(0, 6).map((subj, idx) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => handleNav('auth', { authRole: 'student', subjectId: subj.id })}
                  className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#334155] hover:bg-[#f0f5ef] hover:text-[#0f1222] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: subj.accentHex || DEFAULT_DOT_COLORS[idx % DEFAULT_DOT_COLORS.length] }}
                    />
                    <span className="truncate">{subj.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#64748b] tabular-nums shrink-0">
                    {subj.quizCount}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom account section */}
      <div className="p-4 border-t border-[#e5ebe7] bg-[#f8faf7]">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl forest-gradient text-white font-display-condensed text-base font-black flex items-center justify-center shrink-0">
                {user.fullName
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0f1222] truncate">{user.fullName}</div>
                <div className="text-[11px] font-medium text-[#08482d] capitalize truncate">
                  {user.role} · {user.department}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4ddd7] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleNav('auth', { authRole: 'student' })}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#08482d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0a5a38] transition-colors cursor-pointer"
            >
              <GraduationCap className="h-4 w-4" /> Student Sign In
            </button>
            <button
              type="button"
              onClick={() => handleNav('auth', { authRole: 'teacher' })}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl brand-gradient px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
            >
              <LogIn className="h-4 w-4" /> Faculty Portal
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[264px] lg:flex-col no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / tablet compact top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#dce4df] bg-white/95 backdrop-blur-md px-4 lg:hidden no-print">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#08482d] text-[#dae7c7]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-display-condensed text-xl font-black text-[#0f1222]">Quiz Master</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              handleNav(user ? (user.role === 'teacher' ? 'teacher' : 'student') : 'auth', {
                authRole: user?.role === 'teacher' ? 'teacher' : 'student',
              })
            }
            className="rounded-xl bg-[#08482d] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            {user ? (user.role === 'teacher' ? 'Console' : 'Dashboard') : 'Start Quiz'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dce4df] text-[#0f1222] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile slide-out left drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-[#0f1222]/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-[276px] max-w-[85vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#0f1222] shadow cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="w-full h-full">{renderSidebarContent()}</div>
          </div>
        </div>
      )}
    </>
  );
}
