import { ArrowRight, Award, BookOpen, CheckCircle2, Clock, Code2, ShieldCheck, Timer, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { formatDuration } from '../lib/api';
import type { AppView, LeaderEntry, SubjectItem } from '../types';
import { CurvedCarousel, type ShowcaseCard } from './CurvedCarousel';

const IMG_LIBRARY = '/src/assets/images/amc_campus_library_1797695729869.jpg';
const IMG_LAB = '/src/assets/images/engineering_coding_lab_1797695730346.jpg';
const IMG_STUDY = '/src/assets/images/students_study_collab_1797695729842.jpg';
const IMG_HALL = '/src/assets/images/assessment_hero_workspace_1797695731833.jpg';
const IMG_AMC_BUILDING = '/assets/aistudio/Screenshot__13__d9fa10cd.png';

interface LandingOverview {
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

interface LandingViewProps {
  overview: LandingOverview | null;
  onNavigate: (view: AppView, opts?: { authRole?: 'student' | 'teacher'; subjectId?: number | null }) => void;
}

const STAT_TONES = [
  { bg: 'bg-[#edf5e5]', border: 'border-[#cfe0bd]', num: 'text-[#08482d]' },
  { bg: 'bg-[#eaf2ff]', border: 'border-[#c7dbfd]', num: 'text-[#1d4ed8]' },
  { bg: 'bg-[#f1ebff]', border: 'border-[#d6c8fb]', num: 'text-[#6d28d9]' },
  { bg: 'bg-[#fef6e4]', border: 'border-[#f5dfa9]', num: 'text-[#b45309]' },
  { bg: 'bg-[#e6f6f4]', border: 'border-[#bce3dd]', num: 'text-[#0f766e]' },
];

const SUBJECT_SURFACES = [
  { card: 'bg-white hover:border-[#2563eb]/60', bar: 'from-[#2563eb] to-[#4f46e5]' },
  { card: 'bg-white hover:border-[#08482d]/60', bar: 'from-[#08482d] to-[#10b981]' },
  { card: 'bg-white hover:border-[#6d28d9]/60', bar: 'from-[#6d28d9] to-[#a855f7]' },
  { card: 'bg-white hover:border-[#0284c7]/60', bar: 'from-[#0284c7] to-[#2563eb]' },
  { card: 'bg-white hover:border-[#d97706]/60', bar: 'from-[#d97706] to-[#f59e0b]' },
  { card: 'bg-white hover:border-[#db2777]/60', bar: 'from-[#db2777] to-[#7c3aed]' },
];

export function LandingView({ overview, onNavigate }: LandingViewProps) {
  const stats = overview?.stats ?? {
    subjectsCount: 6,
    quizzesCount: 9,
    questionsCount: 44,
    studentsCount: 6,
    attemptsCount: 24,
  };

  const carouselCards = useMemo<ShowcaseCard[]>(
    () => [
      {
        id: 'amc-main',
        kind: 'photo',
        badge: 'AMC Campus',
        title: 'Engineering Excellence',
        subtitle: 'Live assessment portal',
        image: IMG_AMC_BUILDING,
        imageClass: 'object-[46%_42%] scale-[1.07]',
      },
      {
        id: 'java-card',
        kind: 'color',
        badge: 'CS301',
        title: 'Java Programming',
        subtitle: 'OOP, Collections & Streams',
        bg: 'bg-gradient-to-br from-[#2563eb] via-[#3b82f6] to-[#4f46e5]',
        subjectCode: 'CS301',
      },
      {
        id: 'lab-photo',
        kind: 'photo',
        badge: 'Coding Lab',
        title: 'Timed Practice',
        subtitle: 'Exam & Practice modes',
        image: IMG_LAB,
      },
      {
        id: 'python-card',
        kind: 'color',
        badge: 'CS302',
        title: 'Python 3',
        subtitle: 'Data structures & GIL',
        bg: 'bg-gradient-to-br from-[#08482d] via-[#0d6e47] to-[#10b981]',
        subjectCode: 'CS302',
      },
      {
        id: 'collab-photo',
        kind: 'photo',
        badge: 'Peer Ranks',
        title: 'Live Leaderboard',
        subtitle: 'Compete across semesters',
        image: IMG_STUDY,
      },
      {
        id: 'dbms-card',
        kind: 'color',
        badge: 'CS401',
        title: 'DBMS & SQL',
        subtitle: 'Normalization & ACID',
        bg: 'bg-gradient-to-br from-[#6d28d9] via-[#7c3aed] to-[#a855f7]',
        subjectCode: 'CS401',
      },
      {
        id: 'library-photo',
        kind: 'photo',
        badge: 'Merit Award',
        title: 'Certificates',
        subtitle: 'Verified PDF printouts',
        image: IMG_LIBRARY,
      },
      {
        id: 'cn-card',
        kind: 'color',
        badge: 'CS402',
        title: 'Computer Networks',
        subtitle: 'TCP/IP & subnetting',
        bg: 'bg-gradient-to-br from-[#0284c7] via-[#0ea5e9] to-[#2563eb]',
        subjectCode: 'CS402',
      },
      {
        id: 'hall-photo',
        kind: 'photo',
        badge: 'Auto-Grade',
        title: 'Instant Review',
        subtitle: 'Full answer explanations',
        image: IMG_HALL,
      },
      {
        id: 'math-card',
        kind: 'color',
        badge: 'MA301',
        title: 'Mathematics',
        subtitle: 'Linear algebra & logic',
        bg: 'bg-gradient-to-br from-[#d97706] via-[#ea580c] to-[#db2777]',
        subjectCode: 'MA301',
      },
    ],
    []
  );

  const handleCardClick = (card: ShowcaseCard) => {
    if (card.subjectCode && overview?.subjects) {
      const matched = overview.subjects.find((s) => s.code === card.subjectCode);
      if (matched) {
        onNavigate('auth', { authRole: 'student', subjectId: matched.id });
        return;
      }
    }
    onNavigate('auth', { authRole: 'student' });
  };

  return (
    <div className="pb-20">
      {/* Reelmark-inspired centered hero with mint/blue/violet studio accents & curved draggable carousel */}
      <section className="relative pt-8 sm:pt-11 pb-6 overflow-hidden">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 text-center relative">
          {/* Mint studio trust pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-[#dae7c7] border border-[#bfd5a2] px-4 py-1.5 text-xs sm:text-[13px] font-semibold text-[#08482d]">
            AMC Engineering College · {stats.subjectsCount} Core Subjects
          </div>

          {/* Left hand-drawn // doodle */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute left-10 lg:left-24 top-48 select-none"
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none">
              <path
                d="M16 4 L6 36"
                stroke="#08482d"
                strokeWidth="3.2"
                strokeLinecap="round"
                pathLength="1"
                className="draw-stroke"
              />
              <path
                d="M34 4 L24 36"
                stroke="#2563eb"
                strokeWidth="3.2"
                strokeLinecap="round"
                pathLength="1"
                className="draw-stroke"
              />
            </svg>
          </div>

          {/* Right hand-drawn note + curved arrow pointing down to carousel (never crosses text) */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center pointer-events-none absolute right-6 lg:right-16 top-32 select-none"
          >
            <div className="font-hand text-[26px] leading-[1.02] font-bold text-[#08482d] rotate-[12deg] mb-2">
              Be seen
              <br />
              on top!
            </div>
            <svg width="78" height="106" viewBox="0 0 78 106" fill="none">
              <path
                d="M52 4 C 72 34, 62 72, 22 96"
                stroke="#08482d"
                strokeWidth="2.4"
                strokeLinecap="round"
                pathLength="1"
                className="draw-stroke"
              />
              <path
                d="M30 84 L20 97 L36 99"
                stroke="#08482d"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
                className="draw-stroke"
              />
            </svg>
          </div>

          {/* Massive centered headline */}
          <h1 className="mt-6 font-display-condensed text-[clamp(2.65rem,6vw,4.9rem)] font-black uppercase leading-[0.94] tracking-[-0.035em] text-[#101410] [text-wrap:balance]">
            <span className="block">Master Every Subject</span>
            <span className="block brand-gradient-text tracking-[-0.022em]">with Timed Quizzes</span>
          </h1>

          {/* Centered subline */}
          <p className="mx-auto mt-5 max-w-[580px] text-[15px] sm:text-[17px] leading-relaxed text-[#525866]">
            Interactive assessments crafted for <strong className="font-semibold text-[#08482d]">AMC Engineering College</strong> — timed MCQs, automatic grading, instant answer explanations, printable certificates, and live campus rankings.
          </p>
        </div>

        {/* Full-width cylindrical curved draggable showcase carousel */}
        <div className="mt-7 sm:mt-9">
          <CurvedCarousel cards={carouselCards} onCardClick={handleCardClick} />
        </div>

        {/* Bottom dashed-ring primary CTA + Zero cost handwritten note */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-4 px-4 relative">
          <div className="hidden sm:flex items-center gap-2 mr-1 select-none pointer-events-none">
            <span className="font-hand text-[24px] font-bold text-[#08482d] -rotate-[12deg] leading-none">
              Zero cost
            </span>
            <svg width="42" height="24" viewBox="0 0 42 24" fill="none">
              <path
                d="M2 16 C 14 20, 26 16, 38 9"
                stroke="#08482d"
                strokeWidth="2.2"
                strokeLinecap="round"
                pathLength="1"
                className="draw-stroke"
              />
              <path
                d="M31 7 L39 9 L35 16"
                stroke="#08482d"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
                className="draw-stroke"
              />
            </svg>
          </div>

          <div className="rounded-full border-2 border-dashed border-[#08482d]/45 p-1.5">
            <button
              type="button"
              onClick={() => onNavigate('auth', { authRole: 'student' })}
              className="inline-flex h-[54px] items-center justify-center gap-2.5 rounded-full bg-[#08482d] px-9 text-[15px] font-semibold text-white shadow-[0_14px_26px_-12px_rgba(8,72,45,0.6)] hover:bg-[#0a5a38] transition-colors whitespace-nowrap cursor-pointer"
            >
              Start Quiz <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('auth', { authRole: 'teacher' })}
            className="inline-flex h-[54px] items-center justify-center gap-2 rounded-full bg-white border border-[#cfe0d5] px-7 text-[15px] font-semibold text-[#0f1222] hover:border-[#6d28d9] hover:text-[#6d28d9] transition-colors whitespace-nowrap cursor-pointer"
          >
            Teacher Portal
          </button>
        </div>
      </section>

      {/* Colorful Live Platform Metrics */}
      <section className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 mt-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {[
            { label: 'Core Subjects', value: stats.subjectsCount },
            { label: 'Active Quizzes', value: stats.quizzesCount },
            { label: 'Question Bank', value: stats.questionsCount },
            { label: 'Registered Students', value: stats.studentsCount },
            { label: 'Attempts Graded', value: stats.attemptsCount },
          ].map((metric, idx) => {
            const tone = STAT_TONES[idx % STAT_TONES.length];
            return (
              <div
                key={metric.label}
                className={`rounded-[20px] border px-5 py-5 ${tone.bg} ${tone.border}`}
              >
                <div className={`font-display-condensed text-[34px] font-black leading-none tabular-nums ${tone.num}`}>
                  {metric.value}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-[#334155]">{metric.label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 01. Colorful Subject Catalogue */}
      <section id="subjects" className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#08482d]">01. Curriculum</p>
            <h2 className="mt-2 font-display-condensed text-[clamp(2rem,3.4vw,2.65rem)] font-black uppercase leading-tight text-[#0f1222]">
              Select your subject
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#565b73]">
            Practice core computer science and engineering modules designed around AMC Engineering College coursework.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {(overview?.subjects ?? []).map((subj, idx) => {
            const surf = SUBJECT_SURFACES[idx % SUBJECT_SURFACES.length];
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onNavigate('auth', { authRole: 'student', subjectId: subj.id })}
                className={`group relative overflow-hidden flex flex-col justify-between text-left rounded-[22px] border border-[#dce4df] p-6 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgba(15,18,34,0.22)] transition-all cursor-pointer ${surf.card}`}
              >
                <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${surf.bar}`} />
                <div className="pt-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-[#565b73] tabular-nums">
                      {subj.code} · {subj.department}
                    </span>
                    <span
                      className="h-9 w-9 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: subj.accentHex || '#2563eb' }}
                    >
                      <BookOpen className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#0f1222] group-hover:text-[#08482d] transition-colors">
                    {subj.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#565b73]">{subj.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#e8eeea] flex items-center justify-between text-xs font-medium text-[#565b73] tabular-nums">
                  <span>
                    {subj.quizCount} {subj.quizCount === 1 ? 'quiz' : 'quizzes'} · {subj.questionCount} questions
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#08482d] font-semibold group-hover:translate-x-0.5 transition-transform">
                    Take Quiz <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 02. Real AMC Engineering College Campus Showcase */}
      <section className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 relative overflow-hidden rounded-[26px] min-h-[340px] bg-[#08482d]">
            <img
              src={IMG_AMC_BUILDING}
              alt="AMC Engineering College main campus building"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[45%_42%] scale-[1.06]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#082419]/92 via-[#082419]/28 to-transparent flex flex-col justify-end p-7 sm:p-9">
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#dae7c7]">02. Assessment Studio</p>
              <h2 className="mt-2 font-display-condensed text-[clamp(1.75rem,3vw,2.45rem)] font-black uppercase leading-tight text-white [text-wrap:balance]">
                Real exam conditions with instant feedback
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/85">
                Every submission is graded strictly on the server, saved to your permanent attempt history, and paired with step-by-step explanations and verified certificates.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[26px] bg-white border border-[#dce4df] p-7 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5">
              {[
                {
                  icon: Timer,
                  tint: 'bg-[#dae7c7] text-[#08482d]',
                  title: 'Countdown timer & auto-submission',
                  desc: 'Visual time warnings shift as the exam nears completion and submit answers automatically at 00:00.',
                },
                {
                  icon: CheckCircle2,
                  tint: 'bg-[#dbeafe] text-[#1d4ed8]',
                  title: 'Exam & Practice modes',
                  desc: 'Flag tricky questions for review, jump via the question palette, and inspect full explanations post-submit.',
                },
                {
                  icon: Award,
                  tint: 'bg-[#fef3c7] text-[#b45309]',
                  title: 'Printable merit certificates',
                  desc: 'Passing attempts generate a unique AMC verification code with a print-ready completion certificate.',
                },
                {
                  icon: ShieldCheck,
                  tint: 'bg-[#ede9fe] text-[#6d28d9]',
                  title: 'Role-isolated faculty tools',
                  desc: 'Teachers manage subjects, quizzes, and question banks with student CSV exports and performance charts.',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="flex items-start gap-4">
                    <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${feat.tint}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#0f1222]">{feat.title}</h3>
                      <p className="mt-1 text-sm text-[#565b73] leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 pt-5 border-t border-[#e5ebe7] flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[#565b73]">Also includes full Java 21 / MySQL 8 code</span>
              <button
                type="button"
                onClick={() => onNavigate('blueprint')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#08482d] hover:text-[#2563eb] whitespace-nowrap cursor-pointer"
              >
                <Code2 className="h-4 w-4" /> Open Blueprint
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Top Scholars Leaderboard Preview */}
      <section className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#6d28d9]">03. Rankings</p>
            <h2 className="mt-2 font-display-condensed text-[clamp(2rem,3.3vw,2.5rem)] font-black uppercase leading-tight text-[#0f1222]">
              Top AMC scholars
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#08482d] hover:text-[#2563eb] cursor-pointer whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-[#d97706]" /> View full leaderboard
          </button>
        </div>

        <div className="overflow-x-auto rounded-[22px] bg-white border border-[#dce4df]">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#e5ebe7] bg-[#f8faf7] text-xs font-semibold text-[#565b73]">
                <th className="py-3.5 px-6">Rank</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4 text-right">Attempts</th>
                <th className="py-3.5 px-4 text-right">Total Score</th>
                <th className="py-3.5 px-4 text-right">Avg Accuracy</th>
                <th className="py-3.5 px-6 text-right">Best Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2ef] text-sm">
              {(overview?.topScholars ?? []).map((student, index) => (
                <tr key={student.id} className="hover:bg-[#f5f8f2] transition-colors">
                  <td className="py-4 px-6 font-mono font-bold text-[#08482d] tabular-nums">
                    #{index + 1}
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-semibold text-[#0f1222]">{student.fullName}</div>
                    <div className="font-mono text-xs text-[#565b73]">{student.usn}</div>
                  </td>
                  <td className="py-4 px-4 text-[#565b73]">
                    {student.department} · Sem {student.semester}
                  </td>
                  <td className="py-4 px-4 text-right font-mono tabular-nums text-[#565b73]">{student.attempts}</td>
                  <td className="py-4 px-4 text-right font-mono font-semibold tabular-nums text-[#0f1222]">{student.totalScore}</td>
                  <td className="py-4 px-4 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                    {Number(student.avgPercentage).toFixed(1)}%
                  </td>
                  <td className="py-4 px-6 text-right font-mono tabular-nums text-[#565b73]">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(student.bestTimeSeconds)}
                    </span>
                  </td>
                </tr>
              ))}
              {(!overview || overview.topScholars.length === 0) && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#565b73]">
                    Complete a quiz in Exam mode to appear on the AMC Engineering College leaderboard.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rich Deep Forest-Indigo Footer */}
      <footer className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 mt-20">
        <div className="rounded-[24px] forest-gradient text-white px-7 py-10 sm:px-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="font-display-condensed text-2xl font-black tracking-tight">Quiz Master</div>
            <p className="mt-2 max-w-md text-sm text-white/80">
              Online Quiz and Assessment System for AMC Engineering College. Secure student testing, instant grading, and faculty analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm font-medium text-white/90">
            <button type="button" onClick={() => onNavigate('auth', { authRole: 'student' })} className="hover:text-[#dae7c7] cursor-pointer">
              Student Login
            </button>
            <button type="button" onClick={() => onNavigate('auth', { authRole: 'teacher' })} className="hover:text-[#dae7c7] cursor-pointer">
              Teacher Portal
            </button>
            <button type="button" onClick={() => onNavigate('leaderboard')} className="hover:text-[#dae7c7] cursor-pointer">
              Leaderboard
            </button>
            <button type="button" onClick={() => onNavigate('blueprint')} className="hover:text-[#dae7c7] cursor-pointer">
              Java / MySQL Source Pack
            </button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-[#565b73]">
          AMC Engineering College · Department of Computer Science &amp; Engineering
        </p>
      </footer>
    </div>
  );
}
