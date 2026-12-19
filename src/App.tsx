import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthView } from './components/AuthView';
import { BlueprintView } from './components/BlueprintView';
import { LandingView } from './components/LandingView';
import { LeaderboardView } from './components/LeaderboardView';
import { QuizEngine } from './components/QuizEngine';
import { ResultView } from './components/ResultView';
import { SideNav } from './components/SideNav';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { apiRequest, setAuthToken } from './lib/api';
import type { AppView, LeaderEntry, SubjectItem, ToastNotice, UserProfile } from './types';

interface OverviewPayload {
  stats: {
    subjectsCount: number;
    quizzesCount: number;
    questionsCount: number;
    studentsCount: number;
    attemptsCount: number;
  };
  subjects: SubjectItem[];
  topScholars: (Pick<
    LeaderEntry,
    'id' | 'fullName' | 'usn' | 'department' | 'semester' | 'attempts' | 'totalScore' | 'avgPercentage'
  > & { bestTimeSeconds: number })[];
}

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);

  const [authRole, setAuthRole] = useState<'student' | 'teacher'>('student');
  const [preferredSubjectId, setPreferredSubjectId] = useState<number | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{ id: number; mode: 'exam' | 'practice' } | null>(null);
  const [activeResultId, setActiveResultId] = useState<number | null>(null);
  const [resultBackView, setResultBackView] = useState<'student' | 'teacher'>('student');

  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const toastIdRef = useRef(1);

  const onNotify = useCallback((kind: ToastNotice['kind'], message: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshOverview = useCallback(async () => {
    try {
      const data = await apiRequest<OverviewPayload>('/api/overview');
      setOverview(data);
    } catch {
      // Keep previous overview state silently if unreachable during boot
    }
  }, []);

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  const handleNavigate = useCallback(
    (next: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => {
      if (opts?.subjectId !== undefined) {
        setPreferredSubjectId(opts.subjectId);
      }
      if (opts?.authRole) {
        setAuthRole(opts.authRole);
      }
      if (next === 'auth' && user) {
        // Redirect authenticated users directly to their workspace if they click Start Quiz / Subject cards
        if (opts?.authRole === 'teacher' && user.role !== 'teacher') {
          setView('auth');
          setAuthRole('teacher');
        } else {
          setView(user.role === 'teacher' ? 'teacher' : 'student');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setView(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const handleAuthSuccess = useCallback(
    (authedUser: UserProfile) => {
      setUser(authedUser);
      setView(authedUser.role === 'teacher' ? 'teacher' : 'student');
      void refreshOverview();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [refreshOverview]
  );

  const handleSignOut = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Always clear in-memory session even if server returned 401
    }
    setAuthToken(null);
    setUser(null);
    setActiveQuiz(null);
    setActiveResultId(null);
    setView('landing');
    onNotify('info', 'Signed out successfully.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [onNotify]);

  const handleStartQuiz = useCallback((quizId: number, mode: 'exam' | 'practice') => {
    setActiveQuiz({ id: quizId, mode });
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuizSubmitted = useCallback(
    (resultId: number) => {
      setActiveQuiz(null);
      setActiveResultId(resultId);
      setResultBackView(user?.role === 'teacher' ? 'teacher' : 'student');
      setView('result');
      void refreshOverview();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [refreshOverview, user?.role]
  );

  const handleOpenResult = useCallback(
    (resultId: number, from: 'student' | 'teacher') => {
      setActiveResultId(resultId);
      setResultBackView(from);
      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleRetakeFromResult = useCallback(
    (quizId: number) => {
      if (!user) {
        setAuthRole('student');
        setView('auth');
        return;
      }
      handleStartQuiz(quizId, 'exam');
    },
    [handleStartQuiz, user]
  );

  const handleLeaderboardStart = useCallback(() => {
    if (user) {
      setView(user.role === 'teacher' ? 'teacher' : 'student');
    } else {
      setAuthRole('student');
      setView('auth');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [user]);

  return (
    <div className="min-h-screen text-[#0f1222]">
      {view !== 'quiz' && (
        <SideNav
          view={view}
          user={user}
          subjects={overview?.subjects ?? []}
          onNavigate={handleNavigate}
          onSignOut={() => void handleSignOut()}
        />
      )}

      <main className={view !== 'quiz' ? 'lg:pl-[264px]' : ''}>
        {view === 'landing' && <LandingView overview={overview} onNavigate={handleNavigate} />}

        {view === 'auth' && (
          <AuthView
            initialRole={authRole}
            onSuccess={handleAuthSuccess}
            onBack={() => handleNavigate('landing')}
            onNotify={onNotify}
          />
        )}

        {view === 'student' && user && (
          <StudentDashboard
            user={user}
            initialSubjectId={preferredSubjectId}
            onUserUpdated={setUser}
            onStartQuiz={handleStartQuiz}
            onOpenResult={(id) => handleOpenResult(id, 'student')}
            onOpenLeaderboard={() => handleNavigate('leaderboard')}
            onNotify={onNotify}
          />
        )}

        {view === 'quiz' && user && activeQuiz && (
          <QuizEngine
            quizId={activeQuiz.id}
            mode={activeQuiz.mode}
            onSubmitted={handleQuizSubmitted}
            onExit={() => handleNavigate(user.role === 'teacher' ? 'teacher' : 'student')}
            onNotify={onNotify}
          />
        )}

        {view === 'result' && activeResultId !== null && (
          <ResultView
            resultId={activeResultId}
            backLabel={resultBackView === 'teacher' ? 'Back to Faculty Console' : 'Back to Dashboard'}
            onBack={() => handleNavigate(resultBackView)}
            onRetake={handleRetakeFromResult}
            onOpenLeaderboard={() => handleNavigate('leaderboard')}
          />
        )}

        {view === 'teacher' && user?.role === 'teacher' && (
          <TeacherDashboard
            user={user}
            onOpenResult={(id) => handleOpenResult(id, 'teacher')}
            onOpenLeaderboard={() => handleNavigate('leaderboard')}
            onDataChanged={() => void refreshOverview()}
            onNotify={onNotify}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView currentUserId={user?.id ?? null} onStartQuiz={handleLeaderboardStart} />
        )}

        {view === 'blueprint' && <BlueprintView onNotify={onNotify} />}
      </main>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] no-print"
        >
          {toasts.map((toast) => {
            const Icon = toast.kind === 'error' ? AlertCircle : toast.kind === 'success' ? CheckCircle2 : Info;
            const style =
              toast.kind === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : toast.kind === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-[#d6daea] text-[#0f1222]';
            return (
              <div
                key={toast.id}
                role={toast.kind === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg text-sm font-medium animate-fade-rise ${style}`}
              >
                <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                <span className="flex-1 leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  aria-label="Dismiss notification"
                  className="opacity-65 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
