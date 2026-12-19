import {
  BarChart3,
  BookOpen,
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileQuestion,
  Plus,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest, ApiError, downloadProtectedCsv, formatDateShort, formatDuration } from '../lib/api';
import type {
  ManagedQuestion,
  ManagedQuiz,
  QuizSummary,
  SubjectItem,
  TeacherAnalytics,
  TeacherResultRow,
  TeacherStudent,
  UserProfile,
} from '../types';

interface TeacherDashboardProps {
  user: UserProfile;
  onOpenResult: (resultId: number) => void;
  onOpenLeaderboard: () => void;
  onDataChanged: () => void;
  onNotify: (kind: 'success' | 'error' | 'info', message: string) => void;
}

type TeacherTab = 'overview' | 'subjects' | 'quizzes' | 'students';

const ACCENT_PRESETS = ['#2563EB', '#4F46E5', '#6D28D9', '#0284C7', '#0D9488', '#7C3AED'];
const DIST_ORDER = ['0-39%', '40-59%', '60-74%', '75-89%', '90-100%'];
const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function TeacherDashboard({
  user,
  onOpenResult,
  onOpenLeaderboard,
  onDataChanged,
  onNotify,
}: TeacherDashboardProps) {
  const [tab, setTab] = useState<TeacherTab>('overview');
  const [analytics, setAnalytics] = useState<TeacherAnalytics | null>(null);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [results, setResults] = useState<TeacherResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Filters for Students & Results tab
  const [searchQuery, setSearchQuery] = useState('');
  const [resultSubjectFilter, setResultSubjectFilter] = useState<string>('');

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjDept, setSubjDept] = useState('Computer Science');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjAccent, setSubjAccent] = useState('#2563EB');
  const [savingSubject, setSavingSubject] = useState(false);
  const [confirmDeleteSubjectId, setConfirmDeleteSubjectId] = useState<number | null>(null);

  // Quiz modal state
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<number | null>(null);
  const [qzSubjectId, setQzSubjectId] = useState<number>(0);
  const [qzTitle, setQzTitle] = useState('');
  const [qzDesc, setQzDesc] = useState('');
  const [qzDifficulty, setQzDifficulty] = useState<'Foundation' | 'Intermediate' | 'Advanced'>('Foundation');
  const [qzDuration, setQzDuration] = useState(10);
  const [qzPassPct, setQzPassPct] = useState(50);
  const [qzPublished, setQzPublished] = useState(true);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [confirmDeleteQuizId, setConfirmDeleteQuizId] = useState<number | null>(null);

  // Question builder state
  const [managingQuiz, setManagingQuiz] = useState<ManagedQuiz | null>(null);
  const [loadingManage, setLoadingManage] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [qText, setQText] = useState('');
  const [qMarks, setQMarks] = useState(2);
  const [qExplanation, setQExplanation] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [confirmDeleteQuestionId, setConfirmDeleteQuestionId] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [aRes, sRes, qRes, stRes, rRes] = await Promise.all([
        apiRequest<TeacherAnalytics>('/api/teacher/analytics'),
        apiRequest<{ subjects: SubjectItem[] }>('/api/subjects'),
        apiRequest<{ quizzes: QuizSummary[] }>('/api/quizzes'),
        apiRequest<{ students: TeacherStudent[] }>('/api/teacher/students'),
        apiRequest<{ results: TeacherResultRow[] }>('/api/teacher/results'),
      ]);
      setAnalytics(aRes);
      setSubjects(sRes.subjects);
      setQuizzes(qRes.quizzes);
      setStudents(stRes.students);
      setResults(rRes.results);
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Unable to load faculty console data.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadResultsFiltered = useCallback(async () => {
    const params = new URLSearchParams();
    if (resultSubjectFilter) params.set('subjectId', resultSubjectFilter);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    const qs = params.toString();
    try {
      const res = await apiRequest<{ results: TeacherResultRow[] }>(`/api/teacher/results${qs ? `?${qs}` : ''}`);
      setResults(res.results);
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Unable to filter results.');
    }
  }, [onNotify, resultSubjectFilter, searchQuery]);

  useEffect(() => {
    if (tab !== 'students') return;
    const handle = window.setTimeout(() => {
      void loadResultsFiltered();
    }, 200);
    return () => window.clearTimeout(handle);
  }, [tab, loadResultsFiltered]);

  const orderedDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of analytics?.distribution ?? []) {
      map.set(d.bucket, Number(d.count));
    }
    return DIST_ORDER.map((bucket) => ({ bucket, count: map.get(bucket) ?? 0 }));
  }, [analytics]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadProtectedCsv('/api/teacher/results/export.csv', 'amc-quizmaster-results.csv');
      onNotify('success', 'Student results exported as CSV.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  // ---------- Subject CRUD ----------
  const openNewSubject = () => {
    setEditingSubjectId(null);
    setSubjCode('');
    setSubjName('');
    setSubjDept('Computer Science');
    setSubjDesc('');
    setSubjAccent('#2563EB');
    setSubjectModalOpen(true);
  };

  const openEditSubject = (s: SubjectItem) => {
    setEditingSubjectId(s.id);
    setSubjCode(s.code);
    setSubjName(s.name);
    setSubjDept(s.department);
    setSubjDesc(s.description);
    setSubjAccent(s.accentHex || '#2563EB');
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSubject(true);
    try {
      const payload = {
        code: subjCode,
        name: subjName,
        department: subjDept,
        description: subjDesc,
        accentHex: subjAccent,
      };
      if (editingSubjectId !== null) {
        await apiRequest(`/api/subjects/${editingSubjectId}`, { method: 'PUT', body: JSON.stringify(payload) });
        onNotify('success', `Subject ${subjCode.toUpperCase()} updated.`);
      } else {
        await apiRequest('/api/subjects', { method: 'POST', body: JSON.stringify(payload) });
        onNotify('success', `Subject ${subjCode.toUpperCase()} added.`);
      }
      setSubjectModalOpen(false);
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not save subject.');
    } finally {
      setSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (id: number) => {
    try {
      await apiRequest(`/api/subjects/${id}`, { method: 'DELETE' });
      setConfirmDeleteSubjectId(null);
      onNotify('success', 'Subject deleted.');
      if (managingQuiz && managingQuiz.subjectId === id) {
        setManagingQuiz(null);
      }
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not delete subject.');
    }
  };

  // ---------- Quiz CRUD ----------
  const openNewQuiz = () => {
    setEditingQuizId(null);
    setQzSubjectId(subjects[0]?.id ?? 0);
    setQzTitle('');
    setQzDesc('');
    setQzDifficulty('Foundation');
    setQzDuration(10);
    setQzPassPct(50);
    setQzPublished(true);
    setQuizModalOpen(true);
  };

  const openEditQuiz = (q: QuizSummary) => {
    setEditingQuizId(q.id);
    setQzSubjectId(q.subjectId);
    setQzTitle(q.title);
    setQzDesc(q.description);
    setQzDifficulty(q.difficulty);
    setQzDuration(q.durationMinutes);
    setQzPassPct(q.passingPercentage);
    setQzPublished(q.isPublished);
    setQuizModalOpen(true);
  };

  const handleSaveQuiz = async (e: FormEvent) => {
    e.preventDefault();
    setSavingQuiz(true);
    try {
      const payload = {
        subjectId: qzSubjectId,
        title: qzTitle,
        description: qzDesc,
        difficulty: qzDifficulty,
        durationMinutes: qzDuration,
        passingPercentage: qzPassPct,
        isPublished: qzPublished,
      };
      if (editingQuizId !== null) {
        await apiRequest(`/api/quizzes/${editingQuizId}`, { method: 'PUT', body: JSON.stringify(payload) });
        onNotify('success', 'Quiz updated.');
      } else {
        const created = await apiRequest<{ quizId: number }>('/api/quizzes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('success', 'Quiz created. You can now add questions.');
        setTab('quizzes');
        await openManageQuiz(created.quizId);
      }
      setQuizModalOpen(false);
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not save quiz.');
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleTogglePublish = async (q: QuizSummary) => {
    try {
      await apiRequest(`/api/quizzes/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          subjectId: q.subjectId,
          title: q.title,
          description: q.description,
          difficulty: q.difficulty,
          durationMinutes: q.durationMinutes,
          passingPercentage: q.passingPercentage,
          isPublished: !q.isPublished,
        }),
      });
      onNotify('success', q.isPublished ? 'Quiz moved to draft.' : 'Quiz published to students.');
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Unable to update publish state.');
    }
  };

  const handleDeleteQuiz = async (id: number) => {
    try {
      await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
      setConfirmDeleteQuizId(null);
      if (managingQuiz?.id === id) setManagingQuiz(null);
      onNotify('success', 'Quiz deleted.');
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not delete quiz.');
    }
  };

  // ---------- Question Builder ----------
  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQText('');
    setQMarks(2);
    setQExplanation('');
    setQOptions(['', '', '', '']);
    setQCorrectIndex(0);
  };

  const openManageQuiz = async (quizId: number) => {
    setLoadingManage(true);
    resetQuestionForm();
    try {
      const res = await apiRequest<{ quiz: ManagedQuiz }>(`/api/quizzes/${quizId}/manage`);
      setManagingQuiz(res.quiz);
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Unable to open question builder.');
    } finally {
      setLoadingManage(false);
    }
  };

  const startEditQuestion = (q: ManagedQuestion) => {
    setEditingQuestionId(q.id);
    setQText(q.text);
    setQMarks(q.marks);
    setQExplanation(q.explanation);
    const opts: [string, string, string, string] = [
      q.options[0]?.text ?? '',
      q.options[1]?.text ?? '',
      q.options[2]?.text ?? '',
      q.options[3]?.text ?? '',
    ];
    setQOptions(opts);
    const correctIdx = q.options.findIndex((o) => o.isCorrect);
    setQCorrectIndex(correctIdx >= 0 ? correctIdx : 0);
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!managingQuiz) return;
    setSavingQuestion(true);
    try {
      const payload = {
        text: qText,
        marks: qMarks,
        explanation: qExplanation,
        options: qOptions,
        correctIndex: qCorrectIndex,
      };
      if (editingQuestionId !== null) {
        await apiRequest(`/api/questions/${editingQuestionId}`, { method: 'PUT', body: JSON.stringify(payload) });
        onNotify('success', 'Question updated.');
      } else {
        await apiRequest(`/api/quizzes/${managingQuiz.id}/questions`, { method: 'POST', body: JSON.stringify(payload) });
        onNotify('success', 'Question added to quiz.');
      }
      resetQuestionForm();
      await openManageQuiz(managingQuiz.id);
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not save question.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!managingQuiz) return;
    try {
      await apiRequest(`/api/questions/${questionId}`, { method: 'DELETE' });
      setConfirmDeleteQuestionId(null);
      if (editingQuestionId === questionId) resetQuestionForm();
      onNotify('success', 'Question removed.');
      await openManageQuiz(managingQuiz.id);
      await loadAll();
      onDataChanged();
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not delete question.');
    }
  };

  const totals = analytics?.totals ?? {
    studentsCount: 0,
    subjectsCount: 0,
    quizzesCount: 0,
    questionsCount: 0,
    attemptsCount: 0,
    avgPercentage: 0,
    passRate: 0,
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8">
      {/* Header banner */}
      <div className="rounded-[24px] bg-[#0f1222] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="font-mono text-xs text-[#93c5fd] tracking-wide">
            {user.usn || 'FAC-AMC'} · Department of {user.department} · Faculty Admin
          </p>
          <h1 className="mt-2 font-display-condensed text-3xl sm:text-4xl font-black uppercase tracking-tight">
            Assessment Command Console
          </h1>
          <p className="mt-1.5 text-sm text-white/75 max-w-xl">
            Manage AMC Engineering College subjects, curate MCQ quizzes with answer keys, monitor student scores, and export CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openNewSubject}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Subject
          </button>
          <button
            type="button"
            onClick={openNewQuiz}
            disabled={subjects.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Quiz
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#0f1222] hover:bg-[#eef2ff] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#2563eb]" /> {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e5f1] rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
        {[
          { label: 'Students', value: totals.studentsCount, color: 'text-[#0f1222]' },
          { label: 'Subjects', value: totals.subjectsCount, color: 'text-[#0f1222]' },
          { label: 'Quizzes', value: totals.quizzesCount, color: 'text-[#0f1222]' },
          { label: 'Questions', value: totals.questionsCount, color: 'text-[#0f1222]' },
          { label: 'Avg Score', value: `${totals.avgPercentage.toFixed(1)}%`, color: 'text-[#2563eb]' },
          { label: 'Pass Rate', value: `${totals.passRate.toFixed(1)}%`, color: 'text-[#6d28d9]' },
        ].map((kpi) => (
          <div key={kpi.label} className="p-5">
            <div className="text-xs font-medium text-[#565b73]">{kpi.label}</div>
            <div className={`mt-1.5 font-display-condensed text-[28px] font-black leading-none tabular-nums ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs + quick leaderboard link */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-[#e2e5f1] gap-1">
          {[
            { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
            { id: 'subjects', label: `Subjects (${subjects.length})`, icon: BookOpen },
            { id: 'quizzes', label: `Quizzes & Questions (${quizzes.length})`, icon: FileQuestion },
            { id: 'students', label: `Students & Results (${students.length})`, icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TeacherTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id ? 'bg-[#0f1222] text-white' : 'text-[#565b73] hover:text-[#0f1222]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#2563eb] hover:text-[#6d28d9] whitespace-nowrap cursor-pointer"
        >
          <Trophy className="h-4 w-4" /> Open Campus Leaderboard
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[320px] rounded-[22px] bg-white border border-[#e2e5f1] animate-pulse" />
          <div className="h-[320px] rounded-[22px] bg-white border border-[#e2e5f1] animate-pulse" />
        </div>
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-[22px] bg-white border border-[#e2e5f1] p-6">
              <h2 className="text-lg font-bold text-[#0f1222]">Subject Performance</h2>
              <p className="mt-1 text-xs text-[#565b73]">Average score percentage and pass rate across subjects.</p>
              <div className="mt-5 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.subjectPerformance ?? []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e5f1" vertical={false} />
                    <XAxis dataKey="code" tick={{ fill: '#565b73', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#565b73', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e5f1', fontSize: '12px' }}
                      formatter={(val: unknown, name: unknown) => [
                        `${Number(val).toFixed(1)}%`,
                        name === 'avgPercentage' ? 'Avg Score' : 'Pass Rate',
                      ]}
                    />
                    <Bar dataKey="avgPercentage" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="passRate" fill="#7c3aed" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[22px] bg-white border border-[#e2e5f1] p-6">
              <h2 className="text-lg font-bold text-[#0f1222]">Score Distribution</h2>
              <p className="mt-1 text-xs text-[#565b73]">Count of graded attempts per percentage band.</p>
              <div className="mt-5 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={orderedDistribution} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e5f1" vertical={false} />
                    <XAxis dataKey="bucket" tick={{ fill: '#565b73', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#565b73', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e5f1', fontSize: '12px' }}
                      formatter={(val: unknown) => [Number(val), 'Attempts']}
                    />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Department breakdown */}
            <div className="lg:col-span-5 rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#e2e5f1]">
                <h2 className="text-base font-bold text-[#0f1222]">Department Performance</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#eef0f7] text-xs font-semibold text-[#565b73]">
                      <th className="py-3 px-6">Department</th>
                      <th className="py-3 px-3 text-right">Students</th>
                      <th className="py-3 px-3 text-right">Attempts</th>
                      <th className="py-3 px-6 text-right">Avg %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef0f7] text-sm">
                    {(analytics?.departmentPerformance ?? []).map((dept) => (
                      <tr key={dept.department} className="hover:bg-[#f8f9fd]">
                        <td className="py-3.5 px-6 font-semibold text-[#0f1222]">{dept.department}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#565b73]">{dept.students}</td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#565b73]">{dept.attempts}</td>
                        <td className="py-3.5 px-6 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                          {Number(dept.avgPercentage).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent graded attempts */}
            <div className="lg:col-span-7 rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#e2e5f1] flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0f1222]">Recent Submissions</h2>
                <button
                  type="button"
                  onClick={() => setTab('students')}
                  className="text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#eef0f7] text-xs font-semibold text-[#565b73]">
                      <th className="py-3 px-6">Student</th>
                      <th className="py-3 px-3">Quiz</th>
                      <th className="py-3 px-3 text-right">Score</th>
                      <th className="py-3 px-3 text-right">Pct</th>
                      <th className="py-3 px-6 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef0f7] text-sm">
                    {(analytics?.recentAttempts ?? []).map((att) => (
                      <tr key={att.id} className="hover:bg-[#f8f9fd]">
                        <td className="py-3 px-6">
                          <div className="font-semibold text-[#0f1222]">{att.studentName}</div>
                          <div className="font-mono text-xs text-[#565b73]">{att.usn}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-[#0f1222] truncate max-w-[200px]">{att.quizTitle}</div>
                          <div className="font-mono text-xs text-[#565b73]">{att.subjectCode} · {att.mode}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f1222]">
                          {att.score}/{att.totalMarks}
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-semibold tabular-nums ${att.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                          {Number(att.percentage).toFixed(1)}%
                        </td>
                        <td className="py-3 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenResult(att.id)}
                            className="text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer whitespace-nowrap"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(!analytics || analytics.recentAttempts.length === 0) && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-[#565b73]">
                          No quiz submissions yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : tab === 'subjects' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((s) => (
            <div key={s.id} className="rounded-[22px] bg-white border border-[#e2e5f1] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-[#565b73]">
                    {s.code} · {s.department}
                  </span>
                  <span className="h-3.5 w-3.5 rounded-full shrink-0" style={{ backgroundColor: s.accentHex || '#2563EB' }} />
                </div>
                <h3 className="mt-3 text-lg font-bold text-[#0f1222]">{s.name}</h3>
                <p className="mt-1.5 text-sm text-[#565b73] leading-relaxed">{s.description || 'Engineering subject module.'}</p>
                <div className="mt-4 pt-3 border-t border-[#eef0f7] text-xs font-mono text-[#565b73] tabular-nums">
                  {s.quizCount} quizzes · {s.questionCount} questions
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2">
                {confirmDeleteSubjectId === s.id ? (
                  <div className="flex items-center gap-2 w-full justify-between text-xs">
                    <span className="text-red-700 font-semibold">Delete subject & quizzes?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDeleteSubject(s.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSubjectId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#d6daea] text-[#0f1222] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditSubject(s)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#d6daea] text-xs font-semibold text-[#0f1222] hover:bg-[#f5f6fb] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSubjectId(s.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'quizzes' ? (
        <div className="space-y-6">
          {managingQuiz ? (
            <div className="rounded-[24px] bg-white border border-[#e2e5f1] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#e2e5f1]">
                <div>
                  <p className="font-mono text-xs text-[#2563eb] font-semibold">
                    {managingQuiz.subjectCode} · {managingQuiz.subjectName} · {managingQuiz.durationMinutes} min · {managingQuiz.totalMarks} total marks
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#0f1222]">
                    Question Builder: {managingQuiz.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setManagingQuiz(null);
                    resetQuestionForm();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#d6daea] text-xs font-semibold text-[#0f1222] hover:bg-[#f5f6fb] cursor-pointer"
                >
                  <X className="h-4 w-4" /> Close Builder
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                {/* Question editor form */}
                <form onSubmit={handleSaveQuestion} className="lg:col-span-5 space-y-4 rounded-[20px] bg-[#f8f9fd] border border-[#e2e5f1] p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0f1222]">
                      {editingQuestionId !== null ? 'Edit Question' : 'Add New Question'}
                    </h3>
                    {editingQuestionId !== null && (
                      <button
                        type="button"
                        onClick={resetQuestionForm}
                        className="text-xs font-semibold text-[#565b73] hover:text-[#0f1222] cursor-pointer"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#33384f] mb-1">Question Prompt</label>
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={qText}
                      onChange={(e) => setQText(e.target.value)}
                      placeholder="Enter the MCQ prompt..."
                      className="w-full rounded-xl border border-[#d6daea] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-[#33384f]">Options (select the correct answer)</div>
                    {qOptions.map((optText, idx) => (
                      <div key={OPTION_LABELS[idx]} className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setQCorrectIndex(idx)}
                          aria-label={`Mark option ${OPTION_LABELS[idx]} as correct`}
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                            qCorrectIndex === idx
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-[#d6daea] text-[#33384f]'
                          }`}
                        >
                          {qCorrectIndex === idx ? <Check className="h-4 w-4" /> : OPTION_LABELS[idx]}
                        </button>
                        <input
                          required
                          type="text"
                          value={optText}
                          onChange={(e) => {
                            const next: [string, string, string, string] = [...qOptions] as [string, string, string, string];
                            next[idx] = e.target.value;
                            setQOptions(next);
                          }}
                          placeholder={`Option ${OPTION_LABELS[idx]}`}
                          className="w-full h-9 rounded-xl border border-[#d6daea] bg-white px-3 text-sm focus:outline-none focus:border-[#2563eb]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#33384f] mb-1">Marks</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        required
                        value={qMarks}
                        onChange={(e) => setQMarks(Number(e.target.value))}
                        className="w-full h-9 rounded-xl border border-[#d6daea] bg-white px-3 font-mono text-sm"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-[#33384f] mb-1">Explanation (shown after submit)</label>
                      <input
                        type="text"
                        value={qExplanation}
                        onChange={(e) => setQExplanation(e.target.value)}
                        placeholder="Why this answer is right"
                        className="w-full h-9 rounded-xl border border-[#d6daea] bg-white px-3 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingQuestion}
                    className="w-full h-11 rounded-xl brand-gradient text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    {savingQuestion ? 'Saving...' : editingQuestionId !== null ? 'Update Question' : 'Add Question to Quiz'}
                  </button>
                </form>

                {/* Existing questions list */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#565b73]">
                    <span>Questions in this quiz ({managingQuiz.questions.length})</span>
                    {loadingManage && <span>Refreshing...</span>}
                  </div>
                  {managingQuiz.questions.length === 0 ? (
                    <div className="rounded-[18px] border border-dashed border-[#d6daea] p-10 text-center text-sm text-[#565b73]">
                      No questions added yet. Use the form on the left to create the first MCQ.
                    </div>
                  ) : (
                    managingQuiz.questions.map((q, idx) => (
                      <div key={q.id} className="rounded-[18px] border border-[#e2e5f1] p-4 sm:p-5 space-y-3">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="font-mono text-xs font-semibold text-[#2563eb]">
                              Q{idx + 1} · {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                            </span>
                            <p className="mt-1 text-sm font-bold text-[#0f1222]">{q.text}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {confirmDeleteQuestionId === q.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteQuestion(q.id)}
                                  className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteQuestionId(null)}
                                  className="px-2.5 py-1 rounded-lg border border-[#d6daea] text-xs font-semibold cursor-pointer"
                                >
                                  No
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditQuestion(q)}
                                  className="p-2 rounded-lg text-[#565b73] hover:bg-[#f5f6fb] hover:text-[#0f1222] cursor-pointer"
                                  aria-label="Edit question"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteQuestionId(q.id)}
                                  className="p-2 rounded-lg text-[#565b73] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                                  aria-label="Delete question"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={opt.id}
                              className={`rounded-lg border px-3 py-2 flex items-center gap-2 ${
                                opt.isCorrect
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                                  : 'border-[#eef0f7] bg-[#f8f9fd] text-[#33384f]'
                              }`}
                            >
                              <span className="font-mono font-bold">{OPTION_LABELS[oIdx]}.</span>
                              <span>{opt.text}</span>
                            </div>
                          ))}
                        </div>
                        {q.explanation && (
                          <p className="text-xs text-[#565b73]">
                            <strong className="text-[#0f1222]">Explanation:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[22px] bg-white border border-[#e2e5f1] overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#e2e5f1] text-xs font-semibold text-[#565b73]">
                    <th className="py-3.5 px-6">Quiz Title</th>
                    <th className="py-3.5 px-4">Subject</th>
                    <th className="py-3.5 px-4">Level</th>
                    <th className="py-3.5 px-3 text-right">Qs</th>
                    <th className="py-3.5 px-3 text-right">Marks</th>
                    <th className="py-3.5 px-3 text-right">Duration</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f7] text-sm">
                  {quizzes.map((q) => (
                    <tr key={q.id} className="hover:bg-[#f8f9fd]">
                      <td className="py-4 px-6">
                        <div className="font-semibold text-[#0f1222]">{q.title}</div>
                        <div className="text-xs text-[#565b73] tabular-nums">{q.attemptCount} attempts · {q.avgScorePct !== null ? `${q.avgScorePct.toFixed(1)}% avg` : 'No attempts'}</div>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#33384f]">
                        {q.subjectCode} · {q.subjectName}
                      </td>
                      <td className="py-4 px-4 text-xs text-[#565b73]">{q.difficulty}</td>
                      <td className="py-4 px-3 text-right font-mono tabular-nums text-[#0f1222]">{q.questionCount}</td>
                      <td className="py-4 px-3 text-right font-mono tabular-nums text-[#0f1222]">{q.totalMarks}</td>
                      <td className="py-4 px-3 text-right font-mono tabular-nums text-[#565b73]">{q.durationMinutes}m</td>
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(q)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                            q.isPublished ? 'text-emerald-700' : 'text-[#565b73]'
                          }`}
                        >
                          {q.isPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          {q.isPublished ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-4 px-6 text-right">
                        {confirmDeleteQuizId === q.id ? (
                          <div className="inline-flex items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => void handleDeleteQuiz(q.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuizId(null)}
                              className="px-2.5 py-1 rounded-lg border border-[#d6daea] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void openManageQuiz(q.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#eef2ff] text-xs font-semibold text-[#2563eb] hover:bg-[#dbeafe] whitespace-nowrap cursor-pointer"
                            >
                              Questions
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditQuiz(q)}
                              aria-label="Edit quiz"
                              className="p-1.5 rounded-lg text-[#565b73] hover:bg-[#f1f3fa] hover:text-[#0f1222] cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuizId(q.id)}
                              aria-label="Delete quiz"
                              className="p-1.5 rounded-lg text-[#565b73] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Registered Students */}
          <div className="rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e2e5f1] flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-[#0f1222]">Registered Students ({students.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-[#eef0f7] text-xs font-semibold text-[#565b73]">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Dept / Sem</th>
                    <th className="py-3 px-3 text-right">Attempts</th>
                    <th className="py-3 px-3 text-right">Total Score</th>
                    <th className="py-3 px-3 text-right">Avg %</th>
                    <th className="py-3 px-6 text-right">Last Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f7] text-sm">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-[#f8f9fd]">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-[#0f1222]">{st.fullName}</div>
                        <div className="font-mono text-xs text-[#565b73]">{st.usn}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565b73]">{st.email}</td>
                      <td className="py-3.5 px-4 text-xs text-[#33384f]">
                        {st.department} · Sem {st.semester}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#565b73]">{st.attempts}</td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold tabular-nums text-[#0f1222]">{st.totalScore}</td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                        {Number(st.avgPercentage).toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-6 text-right text-xs text-[#565b73] whitespace-nowrap">
                        {st.lastAttemptAt ? formatDateShort(st.lastAttemptAt) : 'Not started'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* All Student Results with filters */}
          <div className="rounded-[22px] bg-white border border-[#e2e5f1] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e2e5f1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-base font-bold text-[#0f1222]">All Quiz Results ({results.length})</h2>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#565b73] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student, USN, quiz..."
                    className="h-9 pl-9 pr-3 rounded-xl border border-[#d6daea] text-xs focus:outline-none focus:border-[#2563eb] w-56"
                  />
                </div>
                <select
                  aria-label="Filter results by subject"
                  value={resultSubjectFilter}
                  onChange={(e) => setResultSubjectFilter(e.target.value)}
                  className="h-9 rounded-xl border border-[#d6daea] bg-white px-3 text-xs font-medium text-[#0f1222]"
                >
                  <option value="">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0f1222] text-xs font-semibold text-white hover:bg-[#2563eb] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b border-[#eef0f7] text-xs font-semibold text-[#565b73]">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-4">Quiz</th>
                    <th className="py-3 px-3">Mode</th>
                    <th className="py-3 px-3 text-right">Score</th>
                    <th className="py-3 px-3 text-right">Pct</th>
                    <th className="py-3 px-3 text-right">Time</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-6 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f7] text-sm">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-[#f8f9fd]">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-[#0f1222]">{r.studentName}</div>
                        <div className="font-mono text-xs text-[#565b73]">
                          {r.usn} · {r.department}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#0f1222]">{r.quizTitle}</div>
                        <div className="font-mono text-xs text-[#565b73]">{r.subjectCode}</div>
                      </td>
                      <td className="py-3.5 px-3 capitalize text-xs text-[#565b73]">{r.mode}</td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0f1222]">
                        {r.score}/{r.totalMarks}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                        {Number(r.percentage).toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-[#565b73]">
                        {formatDuration(r.timeTakenSeconds)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`text-xs font-semibold ${r.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                          {r.passed ? 'Passed' : 'Needs Review'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565b73] whitespace-nowrap">{formatDateShort(r.submittedAt)}</td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenResult(r.id)}
                          className="text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] whitespace-nowrap cursor-pointer"
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                  {results.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-sm text-[#565b73]">
                        No results match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Subject Modal */}
      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1222]/55 p-4">
          <form onSubmit={handleSaveSubject} className="w-full max-w-lg rounded-[24px] bg-white p-7 shadow-2xl space-y-4 animate-fade-rise">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#0f1222]">
                {editingSubjectId !== null ? 'Edit Subject' : 'Add Subject'}
              </h3>
              <button type="button" onClick={() => setSubjectModalOpen(false)} className="p-1.5 text-[#565b73] hover:text-[#0f1222] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#33384f] mb-1">Course Code</label>
                <input
                  required
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  placeholder="CS501"
                  className="w-full h-10 rounded-xl border border-[#d6daea] px-3 font-mono text-sm uppercase"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#33384f] mb-1">Subject Name</label>
                <input
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Operating Systems"
                  className="w-full h-10 rounded-xl border border-[#d6daea] px-3 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#33384f] mb-1">Department</label>
              <input
                required
                value={subjDept}
                onChange={(e) => setSubjDept(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#d6daea] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#33384f] mb-1">Description</label>
              <textarea
                rows={3}
                value={subjDesc}
                onChange={(e) => setSubjDesc(e.target.value)}
                placeholder="Brief overview of topics covered..."
                className="w-full rounded-xl border border-[#d6daea] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <span className="block text-xs font-semibold text-[#33384f] mb-2">Accent Color</span>
              <div className="flex items-center gap-2.5">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSubjAccent(hex)}
                    aria-label={`Select color ${hex}`}
                    className={`h-8 w-8 rounded-full cursor-pointer ${subjAccent.toUpperCase() === hex ? 'ring-2 ring-offset-2 ring-[#0f1222]' : ''}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubjectModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#d6daea] text-sm font-semibold text-[#0f1222] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSubject}
                className="h-10 px-5 rounded-xl brand-gradient text-sm font-semibold text-white cursor-pointer"
              >
                {savingSubject ? 'Saving...' : 'Save Subject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quiz Modal */}
      {quizModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1222]/55 p-4">
          <form onSubmit={handleSaveQuiz} className="w-full max-w-lg rounded-[24px] bg-white p-7 shadow-2xl space-y-4 animate-fade-rise">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#0f1222]">
                {editingQuizId !== null ? 'Edit Quiz' : 'Create New Quiz'}
              </h3>
              <button type="button" onClick={() => setQuizModalOpen(false)} className="p-1.5 text-[#565b73] hover:text-[#0f1222] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#33384f] mb-1">Subject</label>
              <select
                required
                value={qzSubjectId}
                onChange={(e) => setQzSubjectId(Number(e.target.value))}
                className="w-full h-10 rounded-xl border border-[#d6daea] bg-white px-3 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#33384f] mb-1">Quiz Title</label>
              <input
                required
                minLength={3}
                value={qzTitle}
                onChange={(e) => setQzTitle(e.target.value)}
                placeholder="Java Collections & Streams"
                className="w-full h-10 rounded-xl border border-[#d6daea] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#33384f] mb-1">Description</label>
              <textarea
                rows={2}
                value={qzDesc}
                onChange={(e) => setQzDesc(e.target.value)}
                placeholder="Short summary for students..."
                className="w-full rounded-xl border border-[#d6daea] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#33384f] mb-1">Difficulty</label>
                <select
                  value={qzDifficulty}
                  onChange={(e) => setQzDifficulty(e.target.value as 'Foundation' | 'Intermediate' | 'Advanced')}
                  className="w-full h-10 rounded-xl border border-[#d6daea] bg-white px-3 text-sm"
                >
                  <option value="Foundation">Foundation</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#33384f] mb-1">Duration (min)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  required
                  value={qzDuration}
                  onChange={(e) => setQzDuration(Number(e.target.value))}
                  className="w-full h-10 rounded-xl border border-[#d6daea] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#33384f] mb-1">Pass %</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  required
                  value={qzPassPct}
                  onChange={(e) => setQzPassPct(Number(e.target.value))}
                  className="w-full h-10 rounded-xl border border-[#d6daea] px-3 font-mono text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-[#33384f] cursor-pointer">
              <input
                type="checkbox"
                checked={qzPublished}
                onChange={(e) => setQzPublished(e.target.checked)}
                className="h-4 w-4 accent-[#2563eb]"
              />
              Publish quiz immediately to students
            </label>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setQuizModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#d6daea] text-sm font-semibold text-[#0f1222] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingQuiz}
                className="h-10 px-5 rounded-xl brand-gradient text-sm font-semibold text-white cursor-pointer"
              >
                {savingQuiz ? 'Saving...' : editingQuizId !== null ? 'Save Changes' : 'Create Quiz'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
