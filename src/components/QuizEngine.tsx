import { ArrowLeft, ArrowRight, Check, Clock, Flag, RotateCcw, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, ApiError, formatDuration } from '../lib/api';
import type { PlayQuiz } from '../types';

interface QuizEngineProps {
  quizId: number;
  mode: 'exam' | 'practice';
  onSubmitted: (resultId: number, autoSubmitted: boolean) => void;
  onExit: () => void;
  onNotify: (kind: 'success' | 'error' | 'info', message: string) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function QuizEngine({ quizId, mode, onSubmitted, onExit, onNotify }: QuizEngineProps) {
  const [quiz, setQuiz] = useState<PlayQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const flaggedRef = useRef(flagged);
  const elapsedRef = useRef(elapsedSeconds);

  answersRef.current = answers;
  flaggedRef.current = flagged;
  elapsedRef.current = elapsedSeconds;

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ quiz: PlayQuiz }>(`/api/quizzes/${quizId}/start`)
      .then((res) => {
        if (!active) return;
        setQuiz(res.quiz);
        setRemainingSeconds(res.quiz.durationMinutes * 60);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load quiz questions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quizId]);

  const submitQuiz = useCallback(
    async (autoSubmitted: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const res = await apiRequest<{ resultId: number }>(`/api/quizzes/${quizId}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: answersRef.current,
            flaggedQuestionIds: Array.from(flaggedRef.current),
            timeTakenSeconds: Math.max(1, elapsedRef.current),
            mode,
            autoSubmitted,
          }),
        });
        if (autoSubmitted) {
          onNotify('info', 'Time expired — your quiz was automatically submitted and graded.');
        } else {
          onNotify('success', 'Quiz submitted and graded successfully.');
        }
        onSubmitted(res.resultId, autoSubmitted);
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        onNotify('error', err instanceof ApiError ? err.message : 'Failed to submit quiz.');
      }
    },
    [mode, onNotify, onSubmitted, quizId]
  );

  // Countdown timer
  useEffect(() => {
    if (!quiz || loading || error) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (mode === 'exam') {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            window.clearInterval(timer);
            void submitQuiz(true);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quiz, loading, error, mode, submitQuiz]);

  // Keyboard navigation shortcuts (1-4 select, Left/Right navigate, F flag)
  useEffect(() => {
    if (!quiz || confirmOpen) return;
    const handler = (e: KeyboardEvent) => {
      const q = quiz.questions[currentIndex];
      if (!q) return;
      if (e.key === 'ArrowRight' && currentIndex < quiz.questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      } else if (e.key.toLowerCase() === 'f') {
        setFlagged((prev) => {
          const next = new Set(prev);
          if (next.has(q.id)) next.delete(q.id);
          else next.add(q.id);
          return next;
        });
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const opt = q.options[Number(e.key) - 1];
        if (opt) {
          setAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [quiz, currentIndex, confirmOpen]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-16">
        <div className="h-[420px] rounded-[24px] bg-white border border-[#e2e5f1] animate-pulse" />
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-16 text-center">
        <div className="rounded-[24px] bg-white border border-[#e2e5f1] p-10">
          <h2 className="text-xl font-bold text-[#0f1222]">Could not start quiz</h2>
          <p className="mt-2 text-sm text-[#565b73]">{error ?? 'Quiz unavailable.'}</p>
          <button
            type="button"
            onClick={onExit}
            className="mt-6 rounded-xl bg-[#0f1222] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = quiz.questions.length;
  const unansweredCount = totalQuestions - answeredCount;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100);
  const timerUrgent = mode === 'exam' && remainingSeconds <= 60;
  const timerCritical = mode === 'exam' && remainingSeconds <= 20;

  const toggleFlag = () => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) next.delete(question.id);
      else next.add(question.id);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      {/* Top quiz status bar */}
      <div className="rounded-[20px] bg-white border border-[#e2e5f1] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs font-medium text-[#565b73]">
            {quiz.subjectCode} · {quiz.subjectName} · {mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
          </div>
          <h1 className="text-lg font-bold text-[#0f1222]">{quiz.title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-base font-semibold tabular-nums border ${
              timerCritical
                ? 'bg-red-50 border-red-300 text-red-700'
                : timerUrgent
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-[#f5f6fb] border-[#e2e5f1] text-[#0f1222]'
            }`}
          >
            <Clock className="h-4 w-4" />
            {mode === 'exam' ? formatDuration(remainingSeconds) : formatDuration(elapsedSeconds)}
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl brand-gradient px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Send className="h-4 w-4" /> Submit
          </button>
        </div>
      </div>

      {/* Thin progress bar */}
      <div className="mt-3 h-1.5 w-full rounded-full bg-[#e2e5f1] overflow-hidden">
        <div
          className="h-full brand-gradient transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main two-column workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question canvas */}
        <div className="lg:col-span-8 rounded-[24px] bg-white border border-[#e2e5f1] p-6 sm:p-9">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#eef0f7]">
            <span className="font-mono text-xs font-semibold text-[#2563eb] tabular-nums">
              Question {currentIndex + 1} of {totalQuestions} · {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                flagged.has(question.id)
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'border-[#e2e5f1] text-[#565b73] hover:text-[#0f1222]'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {flagged.has(question.id) ? 'Flagged' : 'Flag for review'}
            </button>
          </div>

          <h2 className="mt-6 text-xl sm:text-[22px] font-bold text-[#0f1222] leading-snug">
            {question.text}
          </h2>

          <div className="mt-7 space-y-3">
            {question.options.map((opt, idx) => {
              const selected = answers[question.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: opt.id }))}
                  className={`w-full flex items-center gap-4 text-left rounded-[16px] border px-5 py-4 transition-all cursor-pointer ${
                    selected
                      ? 'border-[#2563eb] bg-[#eff6ff] shadow-[0_0_0_1px_#2563eb]'
                      : 'border-[#e2e5f1] bg-white hover:border-[#93c5fd] hover:bg-[#f8faff]'
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      selected ? 'brand-gradient text-white' : 'bg-[#f1f3fa] text-[#33384f]'
                    }`}
                  >
                    {selected ? <Check className="h-4 w-4" /> : OPTION_LABELS[idx]}
                  </span>
                  <span className="text-[15px] font-medium text-[#0f1222]">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {/* Navigation controls */}
          <div className="mt-9 pt-6 border-t border-[#eef0f7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[#d6daea] text-sm font-semibold text-[#0f1222] hover:bg-[#f5f6fb] disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </button>
              {answers[question.id] !== undefined && (
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[question.id];
                      return next;
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl text-xs font-semibold text-[#565b73] hover:text-[#0f1222] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>

            {currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#0f1222] text-sm font-semibold text-white hover:bg-[#2563eb] transition-colors cursor-pointer"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl brand-gradient text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
              >
                Finish & Submit <Send className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mt-4 text-xs text-[#565b73]">
            Shortcuts: keys 1–4 select an option, Left/Right arrows move between questions, F flags for review.
          </p>
        </div>

        {/* Question palette sidebar */}
        <aside className="lg:col-span-4 rounded-[24px] bg-white border border-[#e2e5f1] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0f1222]">Question Palette</h3>
            <span className="font-mono text-xs text-[#565b73] tabular-nums">
              {answeredCount}/{totalQuestions} answered
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            {quiz.questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = flagged.has(q.id);
              let cls = 'bg-[#f5f6fb] text-[#33384f] border-[#e2e5f1]';
              if (isFlagged) cls = 'bg-amber-50 text-amber-800 border-amber-300';
              else if (isAnswered) cls = 'bg-[#2563eb] text-white border-[#2563eb]';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  className={`h-11 rounded-xl border font-mono text-sm font-semibold tabular-nums transition-all cursor-pointer ${cls} ${
                    isCurrent ? 'ring-2 ring-[#6d28d9] ring-offset-2' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#eef0f7] grid grid-cols-2 gap-2.5 text-xs text-[#565b73]">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-[#2563eb]" /> Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-[#f5f6fb] border border-[#d6daea]" /> Unanswered ({unansweredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-amber-100 border border-amber-400" /> Flagged ({flagged.size})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border-2 border-[#6d28d9]" /> Active
            </div>
          </div>

          <div className="pt-4 border-t border-[#eef0f7] flex items-center justify-between">
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-semibold text-[#565b73] hover:text-red-600 cursor-pointer"
            >
              Exit quiz
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="text-xs font-semibold text-[#2563eb] hover:text-[#6d28d9] cursor-pointer"
            >
              Review & Submit
            </button>
          </div>
        </aside>
      </div>

      {/* Submit confirmation modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1222]/55 p-4">
          <div className="w-full max-w-md rounded-[24px] bg-white p-7 shadow-2xl animate-fade-rise">
            <h3 className="text-xl font-bold text-[#0f1222]">Submit your quiz?</h3>
            <p className="mt-2 text-sm text-[#565b73] leading-relaxed">
              You have answered <strong className="text-[#0f1222]">{answeredCount}</strong> of{' '}
              <strong className="text-[#0f1222]">{totalQuestions}</strong> questions.
              {unansweredCount > 0 ? ` ${unansweredCount} unanswered item${unansweredCount === 1 ? '' : 's'} will receive 0 marks.` : ''}
              {flagged.size > 0 ? ` ${flagged.size} flagged question${flagged.size === 1 ? '' : 's'} remain marked for review.` : ''}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-11 px-5 rounded-xl border border-[#d6daea] text-sm font-semibold text-[#0f1222] hover:bg-[#f5f6fb] cursor-pointer"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitQuiz(false)}
                className="h-11 px-5 rounded-xl brand-gradient text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Grading...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
