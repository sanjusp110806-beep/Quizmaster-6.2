import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, UserProfile } from '../types';

interface TopNavProps {
  view: AppView;
  user: UserProfile | null;
  onNavigate: (view: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => void;
  onSignOut: () => void;
}

export function TopNav({ view, user, onNavigate, onSignOut }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (next: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => {
    setMobileOpen(false);
    onNavigate(next, opts);
  };

  const handleSection = (id: string) => {
    setMobileOpen(false);
    if (view !== 'landing') {
      onNavigate('landing');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const primaryLabel = user ? (user.role === 'teacher' ? 'Teacher Portal' : 'Dashboard') : 'Start Quiz';
  const primaryAction = () => {
    if (user) {
      handleNav(user.role === 'teacher' ? 'teacher' : 'student');
    } else {
      handleNav('auth', { authRole: 'student' });
    }
  };

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 lg:px-10 no-print">
      <div className="mx-auto max-w-[1360px] rounded-b-[20px] bg-white border border-t-0 border-[#e2e5f1] shadow-[0_14px_34px_-24px_rgba(15,18,34,0.28)]">
        <div className="flex h-[68px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single-element display wordmark */}
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="font-display-condensed text-[24px] font-black tracking-tight text-[#0f1222] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-4"
          >
            Quiz Master
          </button>

          {/* Zone 2: 4–5 concise single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#565b73]">
            <button
              type="button"
              onClick={() => handleSection('subjects')}
              className="hover:text-[#0f1222] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Subjects
            </button>
            <button
              type="button"
              onClick={() => handleNav('leaderboard')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${view === 'leaderboard' ? 'text-[#2563eb] font-semibold' : 'hover:text-[#0f1222]'}`}
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => handleNav('blueprint')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${view === 'blueprint' ? 'text-[#2563eb] font-semibold' : 'hover:text-[#0f1222]'}`}
            >
              Source Pack
            </button>
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="hover:text-[#0f1222] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth', { authRole: 'teacher' })}
                className="hover:text-[#0f1222] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Faculty
              </button>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={primaryAction}
              className="hidden sm:inline-flex items-center justify-center rounded-[14px] brand-gradient px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-2"
            >
              {primaryLabel}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2e5f1] text-[#0f1222] hover:bg-[#f5f6fb] cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu panel */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#e2e5f1] px-5 py-4 space-y-2 animate-fade-rise">
            <button type="button" onClick={() => handleSection('subjects')} className="block w-full text-left py-2.5 text-sm font-medium text-[#0f1222]">
              Subjects
            </button>
            <button type="button" onClick={() => handleNav('leaderboard')} className="block w-full text-left py-2.5 text-sm font-medium text-[#0f1222]">
              Leaderboard
            </button>
            <button type="button" onClick={() => handleNav('blueprint')} className="block w-full text-left py-2.5 text-sm font-medium text-[#0f1222]">
              Source Pack
            </button>
            {user ? (
              <button type="button" onClick={() => { setMobileOpen(false); onSignOut(); }} className="block w-full text-left py-2.5 text-sm font-medium text-[#565b73]">
                Sign Out
              </button>
            ) : (
              <button type="button" onClick={() => handleNav('auth', { authRole: 'teacher' })} className="block w-full text-left py-2.5 text-sm font-medium text-[#0f1222]">
                Faculty Portal
              </button>
            )}
            <button
              type="button"
              onClick={primaryAction}
              className="mt-2 w-full rounded-[14px] brand-gradient px-5 py-3 text-sm font-semibold text-white"
            >
              {primaryLabel}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
