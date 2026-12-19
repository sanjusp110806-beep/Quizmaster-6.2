import { Award, Clock, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, ApiError, formatDuration } from '../lib/api';
import type { LeaderEntry, SubjectItem } from '../types';

interface LeaderboardViewProps {
  currentUserId: number | null;
  onStartQuiz: () => void;
}

export function LeaderboardView({ currentUserId, onStartQuiz }: LeaderboardViewProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [leaders, setLeaders] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ subjects: SubjectItem[] }>('/api/subjects')
      .then((res) => setSubjects(res.subjects))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const qs = selectedSubject !== null ? `?subjectId=${selectedSubject}` : '';
    apiRequest<{ leaders: LeaderEntry[] }>(`/api/leaderboard${qs}`)
      .then((res) => {
        if (!active) return;
        setLeaders(res.leaders);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load leaderboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubject]);

  const topThree = leaders.slice(0, 3);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#4338ca]">
            AMC Engineering College · Exam Mode
          </p>
          <h1 className="mt-2 font-display-condensed text-4xl sm:text-5xl font-black uppercase leading-none text-[#0f1222]">
            Campus Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[#565b73] max-w-xl">
            Ranked by total Exam mode score, average accuracy, and fastest average completion time.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartQuiz}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[14px] brand-gradient text-sm font-semibold text-white hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trophy className="h-4 w-4" /> Take an Exam
        </button>
      </div>

      {/* Subject filter strip */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedSubject(null)}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
            selectedSubject === null
              ? 'bg-[#2563eb] border-[#2563eb] text-white'
              : 'bg-white border-[#e2e5f1] text-[#33384f] hover:border-[#2563eb]/50'
          }`}
        >
          Overall Campus
        </button>
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedSubject(s.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              selectedSubject === s.id
                ? 'bg-[#2563eb] border-[#2563eb] text-white'
                : 'bg-white border-[#e2e5f1] text-[#33384f] hover:border-[#2563eb]/50'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-40 rounded-[22px] bg-white border border-[#e2e5f1] animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-[22px] bg-white border border-[#e2e5f1] animate-pulse" />
        </div>
      ) : error ? (
        <div className="rounded-[22px] bg-white border border-red-200 p-8 text-center text-sm text-red-700">{error}</div>
      ) : leaders.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-[#e2e5f1] p-12 text-center">
          <p className="text-base font-bold text-[#0f1222]">No ranked exam attempts yet</p>
          <p className="mt-1 text-sm text-[#565b73]">Complete a quiz in Exam mode to appear at the top of this subject leaderboard.</p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {topThree.map((entry, idx) => {
              const isFirst = idx === 0;
              const isMe = currentUserId !== null && entry.id === currentUserId;
              return (
                <div
                  key={entry.id}
                  className={`rounded-[24px] p-6 flex flex-col justify-between border ${
                    isFirst
                      ? 'brand-gradient text-white border-transparent shadow-[0_18px_40px_-24px_rgba(37,99,235,0.75)]'
                      : isMe
                        ? 'bg-[#eff6ff] border-[#2563eb] text-[#0f1222]'
                        : 'bg-white border-[#e2e5f1] text-[#0f1222]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className={`font-display-condensed text-4xl font-black leading-none tabular-nums ${isFirst ? 'text-white' : 'text-[#2563eb]'}`}>
                        #{entry.rank}
                      </span>
                      <h2 className="mt-3 text-lg font-bold leading-tight">
                        {entry.fullName}
                        {isMe ? ' (You)' : ''}
                      </h2>
                      <p className={`mt-1 font-mono text-xs ${isFirst ? 'text-white/80' : 'text-[#565b73]'}`}>
                        {entry.usn} · {entry.department} · Sem {entry.semester}
                      </p>
                    </div>
                    <Award className={`h-6 w-6 shrink-0 ${isFirst ? 'text-white/90' : 'text-[#6d28d9]'}`} />
                  </div>

                  <div className={`mt-6 pt-4 border-t grid grid-cols-3 gap-2 text-xs ${isFirst ? 'border-white/25' : 'border-[#eef0f7]'}`}>
                    <div>
                      <div className={isFirst ? 'text-white/75' : 'text-[#565b73]'}>Score</div>
                      <div className="mt-0.5 font-mono text-base font-bold tabular-nums">{entry.totalScore}</div>
                    </div>
                    <div>
                      <div className={isFirst ? 'text-white/75' : 'text-[#565b73]'}>Accuracy</div>
                      <div className="mt-0.5 font-mono text-base font-bold tabular-nums">{Number(entry.avgPercentage).toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className={isFirst ? 'text-white/75' : 'text-[#565b73]'}>Avg Time</div>
                      <div className="mt-0.5 font-mono text-base font-bold tabular-nums">{formatDuration(entry.avgTimeSeconds)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Ranking Table */}
          <div className="rounded-[22px] bg-white border border-[#e2e5f1] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#e2e5f1] text-xs font-semibold text-[#565b73]">
                  <th className="py-3.5 px-6">Rank</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-3 text-right">Attempts</th>
                  <th className="py-3.5 px-3 text-right">Total Score</th>
                  <th className="py-3.5 px-3 text-right">Avg Accuracy</th>
                  <th className="py-3.5 px-3 text-right">Best %</th>
                  <th className="py-3.5 px-6 text-right">Avg Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f7] text-sm">
                {leaders.map((entry) => {
                  const isMe = currentUserId !== null && entry.id === currentUserId;
                  return (
                    <tr key={entry.id} className={isMe ? 'bg-[#eff6ff]' : 'hover:bg-[#f8f9fd] transition-colors'}>
                      <td className="py-4 px-6 font-mono font-bold text-[#0f1222] tabular-nums">#{entry.rank}</td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-[#0f1222]">
                          {entry.fullName}
                          {isMe && <span className="ml-2 text-xs font-semibold text-[#2563eb]">You</span>}
                        </div>
                        <div className="font-mono text-xs text-[#565b73]">{entry.usn}</div>
                      </td>
                      <td className="py-4 px-4 text-[#565b73]">
                        {entry.department} · Sem {entry.semester}
                      </td>
                      <td className="py-4 px-3 text-right font-mono tabular-nums text-[#565b73]">{entry.attempts}</td>
                      <td className="py-4 px-3 text-right font-mono font-semibold tabular-nums text-[#0f1222]">
                        {entry.totalScore}
                        <span className="text-xs font-normal text-[#565b73]">/{entry.totalPossible}</span>
                      </td>
                      <td className="py-4 px-3 text-right font-mono font-semibold tabular-nums text-[#2563eb]">
                        {Number(entry.avgPercentage).toFixed(1)}%
                      </td>
                      <td className="py-4 px-3 text-right font-mono tabular-nums text-[#6d28d9]">
                        {Number(entry.bestPercentage).toFixed(1)}%
                      </td>
                      <td className="py-4 px-6 text-right font-mono tabular-nums text-[#565b73]">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Clock className="h-3.5 w-3.5" /> {formatDuration(entry.avgTimeSeconds)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
