import { ArrowLeft, Award, CheckCircle2, Printer, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, ApiError, formatDateShort, formatDuration } from '../lib/api';
import type { ResultDetail, ReviewItem } from '../types';

interface ResultViewProps {
  resultId: number;
  backLabel: string;
  onBack: () => void;
  onRetake: (quizId: number) => void;
  onOpenLeaderboard: () => void;
}

export function ResultView({ resultId, backLabel, onBack, onRetake, onOpenLeaderboard }: ResultViewProps) {
  const [result, setResult] = useState<ResultDetail | null>(null);
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ result: ResultDetail; review: ReviewItem[] }>(`/api/results/${resultId}`)
      .then((res) => {
        if (!active) return;
        setResult(res.result);
        setReview(res.review);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load quiz report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resultId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-12">
        <div className="h-[340px] rounded-[24px] bg-white border border-[#e2e5f1] animate-pulse" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-16 text-center">
        <div className="rounded-[24px] bg-white border border-[#e2e5f1] p-10">
          <h2 className="text-xl font-bold text-[#0f1222]">Report unavailable</h2>
          <p className="mt-2 text-sm text-[#565b73]">{error ?? 'Result not found.'}</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 rounded-xl bg-[#0f1222] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            {backLabel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#565b73] hover:text-[#0f1222] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {result.passed && result.certificateCode && (
            <button
              type="button"
              onClick={() => setShowCertificate((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2563eb] bg-[#eff6ff] px-4 py-2.5 text-xs font-semibold text-[#2563eb] hover:bg-[#dbeafe] cursor-pointer"
            >
              <Award className="h-4 w-4" /> {showCertificate ? 'Hide Certificate' : 'Merit Certificate'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-2 rounded-xl border border-[#d6daea] bg-white px-4 py-2.5 text-xs font-semibold text-[#0f1222] hover:bg-[#f5f6fb] cursor-pointer"
          >
            <Trophy className="h-4 w-4 text-[#6d28d9]" /> Leaderboard
          </button>
          <button
            type="button"
            onClick={() => onRetake(result.quizId)}
            className="inline-flex items-center gap-2 rounded-xl brand-gradient px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> Retake Quiz
          </button>
        </div>
      </div>

      {/* Score summary banner */}
      <div className="rounded-[26px] bg-white border border-[#e2e5f1] overflow-hidden no-print">
        <div className={`px-7 py-8 sm:px-9 text-white ${result.passed ? 'brand-gradient' : 'bg-[#0f1222]'}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="font-mono text-xs text-white/80">
                {result.subjectCode} · {result.subjectName} · {result.mode.toUpperCase()}
                {result.autoSubmitted ? ' · Auto-submitted at 00:00' : ''}
              </p>
              <h1 className="mt-2 font-display-condensed text-3xl sm:text-4xl font-black uppercase tracking-tight">
                {result.quizTitle}
              </h1>
              <p className="mt-2 text-sm text-white/85">
                {result.passed
                  ? `Passed with distinction criteria (${result.passingPercentage}% required). Well done, ${result.studentName}.`
                  : `Scored below the ${result.passingPercentage}% passing threshold. Review the explanations below and retake when ready.`}
              </p>
            </div>
            <div className="text-left md:text-right shrink-0">
              <div className="font-display-condensed text-[56px] leading-none font-black tabular-nums">
                {Number(result.percentage).toFixed(1)}%
              </div>
              <div className="mt-1 font-mono text-sm text-white/90 tabular-nums">
                {result.score} / {result.totalMarks} marks
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e5f1]">
          <div className="p-5 sm:p-6">
            <div className="text-xs font-medium text-[#565b73]">Correct</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">{result.correctCount}</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs font-medium text-[#565b73]">Incorrect</div>
            <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums">{result.wrongCount}</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs font-medium text-[#565b73]">Unanswered</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#565b73] tabular-nums">{result.unansweredCount}</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs font-medium text-[#565b73]">Time Taken</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#0f1222] tabular-nums">{formatDuration(result.timeTakenSeconds)}</div>
          </div>
        </div>
      </div>

      {/* Printable Certificate */}
      {showCertificate && result.passed && result.certificateCode && (
        <div className="certificate-print-area rounded-[26px] bg-white border-2 border-[#2563eb] p-8 sm:p-12 shadow-[0_20px_50px_-30px_rgba(37,99,235,0.45)]">
          <div className="border border-[#e2e5f1] rounded-[18px] overflow-hidden text-center">
            <div className="relative h-32 sm:h-40 w-full overflow-hidden bg-[#0f1222]">
              <img
                src="/assets/aistudio/Screenshot__13__d9fa10cd.png"
                alt="AMC Engineering College campus"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[46%_46%] scale-[1.05]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f1222]/80 via-[#0f1222]/25 to-transparent flex items-end justify-center pb-4">
                <p className="text-xs font-semibold tracking-[0.2em] uppercase text-white">
                  AMC Engineering College · Bengaluru
                </p>
              </div>
            </div>
            <div className="p-8 sm:p-11 space-y-5">
              <h2 className="font-display-condensed text-4xl sm:text-5xl font-black uppercase tracking-tight brand-gradient-text">
                Certificate of Merit
              </h2>
              <p className="text-sm text-[#565b73]">This certifies that</p>
            <div className="text-3xl font-bold text-[#0f1222]">{result.studentName}</div>
            <p className="font-mono text-xs text-[#565b73]">
              USN: {result.studentUsn} · Department of {result.studentDepartment} · Semester {result.studentSemester}
            </p>
            <p className="mx-auto max-w-xl text-sm text-[#33384f] leading-relaxed">
              has successfully completed the online assessment <strong>{result.quizTitle}</strong> ({result.subjectCode} — {result.subjectName}) with a verified score of{' '}
              <strong>
                {result.score}/{result.totalMarks} ({Number(result.percentage).toFixed(1)}%)
              </strong>.
            </p>
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#e2e5f1] text-xs text-[#565b73]">
              <span className="font-mono">Verification ID: {result.certificateCode}</span>
              <span>Issued on {formatDateShort(result.submittedAt)}</span>
            </div>
            </div>
          </div>
          <div className="mt-6 flex justify-end no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1222] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2563eb] cursor-pointer"
            >
              <Printer className="h-4 w-4" /> Print / Save as PDF
            </button>
          </div>
        </div>
      )}

      {/* Question-by-question answer & explanation review */}
      <div className="space-y-4 no-print">
        <h2 className="text-xl font-bold text-[#0f1222]">Answer Key & Explanations</h2>
        {review.map((item, idx) => (
          <div key={item.questionId} className="rounded-[22px] bg-white border border-[#e2e5f1] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-[#565b73] tabular-nums">
                Question {idx + 1} · {item.marks} marks {item.flagged ? '· Flagged during attempt' : ''}
              </span>
              <span className={`inline-flex items-center gap-1 font-semibold ${item.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>
                {item.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Correct
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" /> {item.selectedOptionId ? 'Incorrect' : 'Unanswered'}
                  </>
                )}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-[#0f1222]">{item.text}</h3>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {item.options.map((opt) => {
                const isUserPick = item.selectedOptionId === opt.id;
                let cls = 'border-[#e2e5f1] bg-[#f8f9fd] text-[#33384f]';
                if (opt.isCorrect) cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold';
                else if (isUserPick && !opt.isCorrect) cls = 'border-red-300 bg-red-50 text-red-900';

                return (
                  <div key={opt.id} className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-2 ${cls}`}>
                    <span>{opt.text}</span>
                    {opt.isCorrect && <span className="text-[11px] font-semibold uppercase text-emerald-700 shrink-0">Correct</span>}
                    {isUserPick && !opt.isCorrect && <span className="text-[11px] font-semibold uppercase text-red-700 shrink-0">Your pick</span>}
                  </div>
                );
              })}
            </div>

            {item.explanation && (
              <p className="mt-4 pt-3 border-t border-[#eef0f7] text-sm text-[#565b73] leading-relaxed">
                <strong className="text-[#0f1222]">Explanation:</strong> {item.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
