import { ArrowRight, CheckCircle2, Clock, Edit3, History, Play, Save, Trophy, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest, ApiError, formatDateShort, formatDuration } from '../lib/api';
import type { AttemptSummary, QuizSummary, SubjectItem, SubjectStat, UserProfile } from '../types';

interface StudentDashboardProps {
  user: UserProfile;
  initialSubjectId?: number | null;
  onUserUpdated: (user: UserProfile) => void;
  onStartQuiz: (quizId: number, mode: 'exam' | 'practice') => void;
  onOpenResult: (resultId: number) => void;
  onOpenLeaderboard: () => void;
  onNotify: (kind: 'success' | 'error' | 'info', message: string) => void;
}

const DEPARTMENTS = ['CSE', 'ISE', 'AIML', 'ECE', 'EEE', 'ME', 'CV', 'DS'];

export function StudentDashboard({
  user,
  initialSubjectId = null,
  onUserUpdated,
  onStartQuiz,
  onOpenResult,
  onOpenLeaderboard,
  onNotify,
}: StudentDashboardProps) {
  const [tab, setTab] = useState<'quizzes' | 'history' | 'profile'>('quizzes');
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [subjectStats, setSubjectStats] = useState<SubjectStat[]>([]);
  const [rank, setRank] = useState<number | null>(null);
  const [totalRanked, setTotalRanked] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(initialSubjectId);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(user.fullName);
  const [editUsn, setEditUsn] = useState(user.usn);
  const [editDept, setEditDept] = useState(user.department);
  const [editSem, setEditSem] = useState(user.semester);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setSelectedSubject(initialSubjectId);
  }, [initialSubjectId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiRequest<{ subjects: SubjectItem[] }>('/api/subjects'),
      apiRequest<{ quizzes: QuizSummary[] }>('/api/quizzes'),
      apiRequest<{ attempts: AttemptSummary[]; subjectStats: SubjectStat[]; rank: number | null; totalRankedStudents: number }>('/api/results/my'),
    ])
      .then(([sRes, qRes, rRes]) => {
        if (!active) return;
        setSubjects(sRes.subjects);
        setQuizzes(qRes.quizzes);
        setAttempts(rRes.attempts);
        setSubjectStats(rRes.subjectStats);
        setRank(rRes.rank);
        setTotalRanked(rRes.totalRankedStudents);
      })
      .catch((err) => {
        if (!active) return;
        onNotify('error', err instanceof ApiError ? err.message : 'Unable to load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onNotify]);

  const filteredQuizzes = quizzes.filter((q) => {
    if (selectedSubject !== null && q.subjectId !== selectedSubject) return false;
    if (selectedDifficulty !== 'ALL' && q.difficulty !== selectedDifficulty) return false;
    return true;
  });

  const avgPct = attempts.length > 0 ? attempts.reduce((sum, a) => sum + Number(a.percentage), 0) / attempts.length : 0;
  const bestPct = attempts.length > 0 ? Math.max(...attempts.map((a) => Number(a.percentage))) : 0;
  const passedCount = attempts.filter((a) => a.passed).length;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: editName, usn: editUsn, department: editDept, semester: editSem }),
      });
      onUserUpdated(res.user);
      setEditingProfile(false);
      onNotify('success', 'Student profile updated.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8">
      {/* Header banner */}
      <div className="rounded-[24px] brand-gradient text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-mono text-xs font-medium text-white/80 tracking-wide">
            {user.usn || 'AMC Student'} · {user.department} · Semester {user.semester}
          </p>
          <h1 className="mt-2 font-display-condensed text-3xl sm:text-4xl font-black uppercase tracking-tight">
            Welcome back, {user.fullName.split(' ')[0]}
          </h1>
          <p className="mt-1.5 text-sm text-white/85 max-w-xl">
            Select a subject below to launch a timed exam or practice session. Every score updates your permanent history and campus rank.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-white px-5 py-3 text-sm font-semibold text-[#0f1222] hover:bg-[#eef2ff] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trophy className="h-4 w-4 text-[#2563eb]" /> View Leaderboard
        </button>
      </div>

      {/* Personal KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e5f1] rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-[#565b73]">Quizzes Completed</div>
          <div className="mt-1.5 font-display-condensed text-3xl font-black text-[#0f1222] tabular-nums">{attempts.length}</div>
          <div className="mt-1 text-xs text-[#565b73] tabular-nums">{passedCount} passed</div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-[#565b73]">Average Accuracy</div>
          <div className="mt-1.5 font-display-condensed text-3xl font-black text-[#2563eb] tabular-nums">{avgPct.toFixed(1)}%</div>
          <div className="mt-1 text-xs text-[#565b73]">Across all attempts</div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-[#565b73]">Best Score</div>
          <div className="mt-1.5 font-display-condensed text-3xl font-black text-[#6d28d9] tabular-nums">{bestPct.toFixed(1)}%</div>
          <div className="mt-1 text-xs text-[#565b73]">Personal high mark</div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-[#565b73]">Campus Rank</div>
          <div className="mt-1.5 font-display-condensed text-3xl font-black text-[#0f1222] tabular-nums">
            {rank !== null ? `#${rank}` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#565b73] tabular-nums">
            {rank !== null ? `Out of ${totalRanked} students` : 'Take an exam to rank'}
          </div>
        </div>
      </div>

      {/* Workspace tab switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#e2e5f1]">
          {[
            { id: 'quizzes', label: 'Available Quizzes', icon: Play },
            { id: 'history', label: `Attempt History (${attempts.length})`, icon: History },
            { id: 'profile', label: 'Profile & Analytics', icon: Edit3 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'quizzes' | 'history' | 'profile')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id ? 'bg-[#0f1222] text-white' : 'text-[#565b73] hover:text-[#0f1222]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-52 rounded-[22px] bg-white border border-[#e2e5f1] animate-pulse" />
          ))}
        </div>
      ) : tab === 'quizzes' ? (
        <div className="space-y-6">
          {/* Subject & difficulty filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubject(null)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  selectedSubject === null
                    ? 'bg-[#2563eb] border-[#2563eb] text-white'
                    : 'bg-white border-[#e2e5f1] text-[#33384f] hover:border-[#2563eb]/50'
                }`}
              >
                All Subjects
              </button>
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSubject(s.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    selectedSubject === s.id
                      ? 'bg-[#2563eb] border-[#2563eb] text-white'
                      : 'bg-white border-[#e2e5f1] text-[#33384f] hover:border-[#2563eb]/50'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by difficulty"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="h-10 rounded-xl border border-[#d6daea] bg-white px-3.5 text-xs font-semibold text-[#0f1222] focus:outline-none focus:border-[#2563eb]"
            >
              <option value="ALL">All Levels</option>
              <option value="Foundation">Foundation</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          {filteredQuizzes.length === 0 ? (
            <div className="rounded-[22px] bg-white border border-[#e2e5f1] p-12 text-center">
              <p className="text-base font-semibold text-[#0f1222]">No quizzes match this filter</p>
              <p className="mt-1 text-sm text-[#565b73]">Try selecting another subject or clearing the difficulty filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject(null);
                  setSelectedDifficulty('ALL');
                }}
                className="mt-4 rounded-xl bg-[#0f1222] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Show all quizzes
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredQuizzes.map((qz) => (
                <div
                  key={qz.id}
                  className="flex flex-col justify-between rounded-[22px] bg-white border border-[#e2e5f1] p-6 hover:border-[#2563eb]/45 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#565b73]">
                      <span className="font-mono font-semibold" style={{ color: qz.accentHex || '#2563eb' }}>
                        {qz.subjectCode} · {qz.subjectName}
                      </span>
                      <span>{qz.difficulty}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#0f1222] leading-snug">{qz.title}</h3>
                    <p className="mt-2 text-sm text-[#565b73] leading-relaxed">{qz.description}</p>

                    <div className="mt-5 grid grid-cols-3 gap-2 pt-4 border-t border-[#eef0f7] text-xs">
                      <div>
                        <div className="text-[#565b73]">Questions</div>
                        <div className="mt-0.5 font-mono font-semibold text-[#0f1222] tabular-nums">{qz.questionCount}</div>
                      </div>
                      <div>
                        <div className="text-[#565b73]">Marks</div>
                        <div className="mt-0.5 font-mono font-semibold text-[#0f1222] tabular-nums">{qz.totalMarks}</div>
                      </div>
                      <div>
                        <div className="text-[#565b73]">Duration</div>
                        <div className="mt-0.5 font-mono font-semibold text-[#0f1222] tabular-nums">{qz.durationMinutes} min</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={qz.questionCount === 0}
                      onClick={() => onStartQuiz(qz.id, 'exam')}
                      className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-xl brand-gradient text-xs font-semibold text-white hover:opacity-95 disabled:opacity-40 cursor-pointer"
                    >
                      Start Exam <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={qz.questionCount === 0}
                      onClick={() => onStartQuiz(qz.id, 'practice')}
                      className="inline-flex items-center justify-center h-11 px-4 rounded-xl border border-[#d6daea] text-xs font-semibold text-[#0f1222] hover:bg-[#f5f6fb] disabled:opacity-40 cursor-pointer"
                    >
                      Practice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'history' ? (
        <div className="rounded-[22px] bg-white border border-[#e2e5f1] overflow-x-auto">
          {attempts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-base font-semibold text-[#0f1222]">No quiz attempts yet</p>
              <p className="mt-1 text-sm text-[#565b73]">Launch any subject quiz to record your first result and certificate.</p>
              <button
                type="button"
                onClick={() => setTab('quizzes')}
                className="mt-4 rounded-xl brand-gradient px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                Browse quizzes
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#e2e5f1] text-xs font-semibold text-[#565b73]">
                  <th className="py-3.5 px-6">Quiz</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-4 text-right">Percentage</th>
                  <th className="py-3.5 px-4 text-right">Time</th>
                  <th className="py-3.5 px-4">Outcome</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-6 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f7] text-sm">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#f8f9fd] transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-[#0f1222]">{a.quizTitle}</div>
                      <div className="font-mono text-xs text-[#565b73]">
                        {a.subjectCode} · {a.subjectName}
                      </div>
                    </td>
                    <td className="py-4 px-4 capitalize text-[#565b73]">{a.mode}</td>
                    <td className="py-4 px-4 text-right font-mono font-semibold tabular-nums text-[#0f1222]">
                      {a.score}/{a.totalMarks}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                      {Number(a.percentage).toFixed(1)}%
                    </td>
                    <td className="py-4 px-4 text-right font-mono tabular-nums text-[#565b73]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {formatDuration(a.timeTakenSeconds)}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${a.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {a.passed ? 'Passed' : 'Needs Review'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#565b73] whitespace-nowrap">{formatDateShort(a.submittedAt)}</td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenResult(a.id)}
                        className="text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] whitespace-nowrap cursor-pointer"
                      >
                        View Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Student profile card */}
          <div className="lg:col-span-5 rounded-[22px] bg-white border border-[#e2e5f1] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-[#0f1222]">Student Profile</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingProfile((p) => !p);
                  setEditName(user.fullName);
                  setEditUsn(user.usn);
                  setEditDept(user.department);
                  setEditSem(user.semester);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer"
              >
                {editingProfile ? (
                  <>
                    <X className="h-3.5 w-3.5" /> Cancel
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </>
                )}
              </button>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#33384f] mb-1">Full Name</label>
                  <input
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#d6daea] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#33384f] mb-1">USN</label>
                  <input
                    required
                    value={editUsn}
                    onChange={(e) => setEditUsn(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#d6daea] px-3 font-mono text-sm uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#33384f] mb-1">Department</label>
                    <select
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#d6daea] bg-white px-3 text-sm"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#33384f] mb-1">Semester</label>
                    <select
                      value={editSem}
                      onChange={(e) => setEditSem(Number(e.target.value))}
                      className="w-full h-10 rounded-xl border border-[#d6daea] bg-white px-3 text-sm"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={sem}>
                          Sem {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl brand-gradient text-xs font-semibold text-white cursor-pointer"
                >
                  <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            ) : (
              <dl className="mt-5 divide-y divide-[#eef0f7] text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">Full Name</dt>
                  <dd className="font-semibold text-[#0f1222] text-right">{user.fullName}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">Email</dt>
                  <dd className="font-medium text-[#0f1222] text-right break-all">{user.email}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">AMC USN</dt>
                  <dd className="font-mono font-semibold text-[#0f1222]">{user.usn}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">Department</dt>
                  <dd className="font-semibold text-[#0f1222]">{user.department}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">Semester</dt>
                  <dd className="font-semibold text-[#0f1222]">Semester {user.semester}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#565b73]">Member Since</dt>
                  <dd className="text-[#565b73]">{formatDateShort(user.createdAt)}</dd>
                </div>
              </dl>
            )}
          </div>

          {/* Subject-wise performance chart */}
          <div className="lg:col-span-7 rounded-[22px] bg-white border border-[#e2e5f1] p-6 sm:p-7">
            <h2 className="text-lg font-bold text-[#0f1222]">Subject-Wise Accuracy</h2>
            <p className="mt-1 text-xs text-[#565b73]">Average percentage scored per completed engineering subject.</p>
            {subjectStats.length === 0 ? (
              <div className="h-[260px] flex items-center justify-center text-sm text-[#565b73]">
                Complete your first quiz to visualize subject performance.
              </div>
            ) : (
              <div className="mt-5 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectStats} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e5f1" vertical={false} />
                    <XAxis dataKey="code" tick={{ fill: '#565b73', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#565b73', fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e5f1', fontSize: '12px' }}
                      formatter={(val: unknown) => [`${Number(val).toFixed(1)}%`, 'Avg Score']}
                    />
                    <Bar dataKey="avgPercentage" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
