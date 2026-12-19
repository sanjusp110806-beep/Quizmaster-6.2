import { ArrowLeft, GraduationCap, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, ApiError, setAuthToken } from '../lib/api';
import type { SetupStatus, UserProfile } from '../types';

const IMG_CAMPUS = '/assets/aistudio/Screenshot__13__d9fa10cd.png';

interface AuthViewProps {
  initialRole: 'student' | 'teacher';
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
  onNotify: (kind: 'success' | 'error' | 'info', message: string) => void;
}

const DEPARTMENTS = ['CSE', 'ISE', 'AIML', 'ECE', 'EEE', 'ME', 'CV', 'DS'];

export function AuthView({ initialRole, onSuccess, onBack, onNotify }: AuthViewProps) {
  const [role, setRole] = useState<'student' | 'teacher'>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shared form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usn, setUsn] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [semester, setSemester] = useState(5);

  useEffect(() => {
    setRole(initialRole);
    setError(null);
  }, [initialRole]);

  useEffect(() => {
    apiRequest<SetupStatus>('/api/auth/setup-status')
      .then((res) => {
        setSetupStatus(res);
        if (initialRole === 'teacher' && !res.teacherClaimed && !res.envTeacherConfigured) {
          setMode('register');
        }
      })
      .catch(() => setSetupStatus({ teacherClaimed: true, envTeacherConfigured: false, demoStudentPasswordConfigured: false }));
  }, [initialRole]);

  const canClaimTeacher = role === 'teacher' && setupStatus !== null && !setupStatus.teacherClaimed && !setupStatus.envTeacherConfigured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (role === 'student' && mode === 'register') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password, usn, department, semester }),
        });
        setAuthToken(res.token);
        onNotify('success', `Welcome to Quiz Master, ${res.user.fullName}.`);
        onSuccess(res.user);
      } else if (role === 'teacher' && canClaimTeacher && mode === 'register') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/claim-teacher', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password, usn: usn || 'FAC-AMC-01', department }),
        });
        setAuthToken(res.token);
        onNotify('success', 'Faculty admin account created and secured.');
        onSuccess(res.user);
      } else {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password, expectedRole: role }),
        });
        setAuthToken(res.token);
        onNotify('success', `Signed in as ${res.user.fullName}.`);
        onSuccess(res.user);
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to complete authentication.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#565b73] hover:text-[#0f1222] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[28px] overflow-hidden bg-white border border-[#e2e5f1] shadow-[0_24px_60px_-36px_rgba(15,18,34,0.28)]">
        {/* Visual campus column */}
        <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[600px] bg-[#0f1222]">
          <img
            src={IMG_CAMPUS}
            alt="AMC Engineering College main campus building"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[46%_40%] scale-[1.06]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1222]/90 via-[#1e1b4b]/45 to-transparent p-8 flex flex-col justify-end">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#93c5fd]">AMC Engineering College</p>
            <h1 className="mt-2 font-display-condensed text-3xl sm:text-4xl font-black uppercase leading-tight text-white">
              {role === 'teacher' ? 'Faculty Assessment Console' : 'Student Quiz Portal'}
            </h1>
            <p className="mt-3 text-sm text-white/80 leading-relaxed">
              {role === 'teacher'
                ? 'Manage subjects, craft MCQ quizzes, monitor live rankings, and export CSV reports.'
                : 'Take timed subject assessments, review correct solutions, track accuracy, and earn certificates.'}
            </p>
          </div>
        </div>

        {/* Auth form column */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12">
          {/* Role switch */}
          <div className="inline-flex p-1 rounded-xl bg-[#f1f3fa] border border-[#e2e5f1]">
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setMode('login');
                setError(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                role === 'student' ? 'bg-white text-[#0f1222] shadow-sm' : 'text-[#565b73] hover:text-[#0f1222]'
              }`}
            >
              <GraduationCap className="h-4 w-4" /> Student
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('teacher');
                setError(null);
                if (setupStatus && !setupStatus.teacherClaimed && !setupStatus.envTeacherConfigured) {
                  setMode('register');
                } else {
                  setMode('login');
                }
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                role === 'teacher' ? 'bg-white text-[#0f1222] shadow-sm' : 'text-[#565b73] hover:text-[#0f1222]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" /> Teacher / Admin
            </button>
          </div>

          <div className="mt-7">
            <h2 className="text-2xl font-bold text-[#0f1222]">
              {role === 'teacher'
                ? canClaimTeacher && mode === 'register'
                  ? 'Set up Faculty Admin account'
                  : 'Teacher Sign In'
                : mode === 'register'
                  ? 'Create Student Account'
                  : 'Student Sign In'}
            </h2>
            <p className="mt-1.5 text-sm text-[#565b73]">
              {role === 'teacher' && canClaimTeacher && mode === 'register'
                ? 'First-run setup: claim the administrator faculty account with your own password. This locks automatically once created.'
                : role === 'teacher'
                  ? 'Sign in with your authorized AMC faculty credentials.'
                  : mode === 'register'
                    ? 'Register with your AMC Engineering College USN to start attempting quizzes.'
                    : 'Access your personal dashboard, attempts, and merit certificates.'}
            </p>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {(mode === 'register' && (role === 'student' || canClaimTeacher)) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={role === 'teacher' ? 'Dr. Anjali Rao' : 'Sanju Patel'}
                    className="w-full h-11 rounded-xl border border-[#d6daea] px-3.5 text-sm text-[#0f1222] focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                  />
                </div>
                <div>
                  <label htmlFor="auth-usn" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                    {role === 'teacher' ? 'Faculty ID' : 'AMC USN'}
                  </label>
                  <input
                    id="auth-usn"
                    type="text"
                    required
                    value={usn}
                    onChange={(e) => setUsn(e.target.value)}
                    placeholder={role === 'teacher' ? 'FAC-AMC-01' : '1AM24CS042'}
                    className="w-full h-11 rounded-xl border border-[#d6daea] px-3.5 font-mono text-sm uppercase text-[#0f1222] focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                College Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'teacher' ? 'Enter faculty email' : 'Enter student email'}
                className="w-full h-11 rounded-xl border border-[#d6daea] px-3.5 text-sm text-[#0f1222] focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full h-11 rounded-xl border border-[#d6daea] px-3.5 text-sm text-[#0f1222] focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
              />
            </div>

            {mode === 'register' && (role === 'student' || canClaimTeacher) && (
              <div className={`grid grid-cols-1 ${role === 'student' ? 'sm:grid-cols-2' : ''} gap-4`}>
                <div>
                  <label htmlFor="auth-dept" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                    Department
                  </label>
                  <select
                    id="auth-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#d6daea] bg-white px-3.5 text-sm text-[#0f1222] focus:outline-none focus:border-[#2563eb]"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                {role === 'student' && (
                  <div>
                    <label htmlFor="auth-sem" className="block text-xs font-semibold text-[#33384f] mb-1.5">
                      Semester
                    </label>
                    <select
                      id="auth-sem"
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full h-11 rounded-xl border border-[#d6daea] bg-white px-3.5 text-sm text-[#0f1222] focus:outline-none focus:border-[#2563eb]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full h-12 rounded-xl brand-gradient text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : role === 'teacher' && canClaimTeacher && mode === 'register'
                  ? 'Create Faculty Admin Account'
                  : mode === 'register'
                    ? 'Register & Enter Dashboard'
                    : 'Sign In'}
            </button>
          </form>

          {role === 'student' && (
            <div className="mt-6 pt-5 border-t border-[#e2e5f1] text-sm text-[#565b73] flex items-center justify-between gap-4">
              <span>{mode === 'login' ? 'New to Quiz Master?' : 'Already have an account?'}</span>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError(null);
                }}
                className="font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer"
              >
                {mode === 'login' ? 'Create student account' : 'Sign in instead'}
              </button>
            </div>
          )}

          {role === 'teacher' && canClaimTeacher && (
            <div className="mt-6 pt-5 border-t border-[#e2e5f1] text-sm text-[#565b73] flex items-center justify-between gap-4">
              <span>{mode === 'register' ? 'Already set up your account?' : 'Need initial setup?'}</span>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'register' ? 'login' : 'register');
                  setError(null);
                }}
                className="font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer"
              >
                {mode === 'register' ? 'Switch to sign in' : 'Claim faculty account'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
