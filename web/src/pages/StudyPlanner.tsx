import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { callAiGateway } from '../lib/api';
import { addDaysIso, DEMO_STUDY_SUBJECTS } from '../lib/demoData';
import { calculateStudySchedule } from '../lib/studyScheduler';
import { deleteStudyPlan, listStudyPlans, saveStudyPlan } from '../lib/storage';
import { EmptyPanel, LoadingPanel } from '../components/StatusViews';
import type {
  DeterministicStudySchedule,
  SavedStudyPlan,
  StudyPlanInsights,
  StudySubjectInput,
} from '../types';

export const StudyPlanner: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<StudySubjectInput[]>(DEMO_STUDY_SUBJECTS);
  const [availableHours, setAvailableHours] = useState<number>(3);
  const [daysToPlan, setDaysToPlan] = useState<number>(7);
  const [schedule, setSchedule] = useState<DeterministicStudySchedule | null>(null);
  const [insights, setInsights] = useState<StudyPlanInsights | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedStudyPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void listStudyPlans(user.uid, user.isDemo).then((plans) => {
      setSavedPlans(plans);
      if (plans[0] && !schedule) {
        setSchedule(plans[0].schedule);
        setInsights(plans[0].insights);
      }
    });
  }, [user]);

  const handleAddSubject = () => {
    setSubjects((prev) => [
      ...prev,
      {
        id: `subj-${Date.now()}`,
        subject: '',
        topics: [''],
        examDate: addDaysIso(10),
        difficulty: 3,
        pendingWeight: 3,
      },
    ]);
  };

  const handleUpdateSubject = (
    id: string,
    patch: Partial<StudySubjectInput>
  ) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleRemoveSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const cleanSubjects = subjects
      .map((s) => ({
        ...s,
        subject: s.subject.trim(),
        topics: s.topics.map((t) => t.trim()).filter(Boolean),
      }))
      .filter((s) => s.subject && s.topics.length > 0 && s.examDate);

    if (cleanSubjects.length === 0) {
      setNotice('Please add at least one subject with one topic and an exam date.');
      return;
    }

    setLoading(true);
    setNotice(null);

    // Deterministic calculation runs immediately and reliably
    const deterministic = calculateStudySchedule({
      subjects: cleanSubjects,
      availableHoursPerDay: availableHours,
      daysToPlan,
    });
    setSchedule(deterministic);

    let aiInsights: StudyPlanInsights | null = null;
    try {
      const resp = await callAiGateway<{
        schedule: DeterministicStudySchedule;
        insights: StudyPlanInsights | null;
      }>(
        '/api/ai/study-plan',
        {
          subjects: cleanSubjects,
          availableHoursPerDay: availableHours,
          daysToPlan,
        },
        user.isDemo
      );
      aiInsights = resp.data.insights;
      setInsights(aiInsights);
    } catch {
      // Deterministic schedule stays intact even if Gemini insights endpoint is offline
      setNotice(
        'Timetable generated deterministically! Start the AI Gateway to add Gemini priority coaching tips.'
      );
    } finally {
      const saved = await saveStudyPlan(user.uid, user.isDemo, {
        subjects: cleanSubjects,
        availableHours,
        schedule: deterministic,
        insights: aiInsights,
      });
      setSavedPlans((prev) => [saved, ...prev]);
      setLoading(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!user) return;
    await deleteStudyPlan(user.uid, user.isDemo, planId);
    setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <CalendarClock className="h-4 w-4" />
            Challenge 02 • Deterministic + AI Coach
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Smart Study Planner</h1>
          <p className="text-sm text-slate-400">
            Reliably computes your timetable using{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-emerald-300">
              priority = urgency × difficulty × pendingWeight
            </code>
            , with optional Gemini study advice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubjects(DEMO_STUDY_SUBJECTS);
            setAvailableHours(3);
            setDaysToPlan(7);
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Load Sample Subjects
        </button>
      </div>

      {/* Planner Form */}
      <form
        onSubmit={handleGenerate}
        className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-slate-300">
            Available study hours per day
            <input
              type="number"
              min={0.5}
              max={16}
              step={0.5}
              value={availableHours}
              onChange={(e) => setAvailableHours(Number(e.target.value) || 1)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-300">
            Schedule horizon (days)
            <select
              value={daysToPlan}
              onChange={(e) => setDaysToPlan(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value={3}>3 days</option>
              <option value={5}>5 days</option>
              <option value={7}>7 days (Weekly)</option>
              <option value={14}>14 days</option>
            </select>
          </label>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Subjects & Topics
            </span>
            <button
              type="button"
              onClick={handleAddSubject}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Subject
            </button>
          </div>

          {subjects.map((subj) => (
            <div
              key={subj.id}
              className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 md:grid-cols-12"
            >
              <div className="space-y-1 md:col-span-3">
                <span className="text-[11px] font-medium text-slate-400">Subject</span>
                <input
                  type="text"
                  value={subj.subject}
                  onChange={(e) => handleUpdateSubject(subj.id, { subject: e.target.value })}
                  placeholder="e.g. Algorithms"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1 md:col-span-4">
                <span className="text-[11px] font-medium text-slate-400">
                  Topics (comma-separated)
                </span>
                <input
                  type="text"
                  value={subj.topics.join(', ')}
                  onChange={(e) =>
                    handleUpdateSubject(subj.id, {
                      topics: e.target.value.split(','),
                    })
                  }
                  placeholder="Trees, Graphs, DP"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <span className="text-[11px] font-medium text-slate-400">Exam Date</span>
                <input
                  type="date"
                  value={subj.examDate}
                  onChange={(e) => handleUpdateSubject(subj.id, { examDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1 md:col-span-1">
                <span className="text-[11px] font-medium text-slate-400">Diff (1-5)</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={subj.difficulty}
                  onChange={(e) =>
                    handleUpdateSubject(subj.id, {
                      difficulty: Math.min(5, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1 md:col-span-1">
                <span className="text-[11px] font-medium text-slate-400">Pending (1-5)</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={subj.pendingWeight}
                  onChange={(e) =>
                    handleUpdateSubject(subj.id, {
                      pendingWeight: Math.min(5, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-end justify-end md:col-span-1">
                <button
                  type="button"
                  onClick={() => handleRemoveSubject(subj.id)}
                  disabled={subjects.length === 1}
                  aria-label="Remove subject"
                  className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:bg-rose-950/40 hover:text-rose-300 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:opacity-60"
          >
            <CalendarClock className="h-4 w-4" />
            {loading ? 'Generating Timetable...' : 'Generate Personalized Timetable'}
          </button>
        </div>
      </form>

      {notice && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
          {notice}
        </div>
      )}

      {loading && <LoadingPanel label="Building priority schedule & study advice..." />}

      {!loading && !schedule && (
        <EmptyPanel
          title="No study timetable generated yet"
          description="Enter your subjects, topics, exam dates, and daily study hours above to calculate your schedule."
        />
      )}

      {!loading && schedule && (
        <div className="space-y-6">
          {/* AI Insights Banner */}
          {insights && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Gemini Study Strategy & Tips
              </div>
              <p className="text-sm text-slate-100">{insights.whyThisPlan}</p>
              <div className="grid gap-3 pt-1 md:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-300">Why These Priorities</div>
                  {insights.priorityReasons.map((r, i) => (
                    <div key={i} className="text-xs text-slate-300">
                      <span className="font-semibold text-emerald-300">{r.subject}:</span> {r.reason}
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-300">Actionable Study Tips</div>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {insights.studyTips.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Priority Ranking Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                <h2 className="font-display text-base font-bold text-white">
                  Calculated Topic Priority Order
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Total scheduled: {schedule.totalHoursAllocated}h
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Subject</th>
                    <th className="py-2 pr-3">Topic</th>
                    <th className="py-2 pr-3">Exam</th>
                    <th className="py-2 pr-3">Priority Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {schedule.priorities.map((p, idx) => (
                    <tr key={`${p.subject}-${p.topic}-${idx}`} className="text-slate-200">
                      <td className="py-2 pr-3 font-mono text-slate-400">#{idx + 1}</td>
                      <td className="py-2 pr-3 font-semibold">{p.subject}</td>
                      <td className="py-2 pr-3">{p.topic}</td>
                      <td className="py-2 pr-3 text-slate-400">
                        {p.examDate} ({p.daysRemaining}d)
                      </td>
                      <td className="py-2 pr-3">
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono font-semibold text-emerald-300">
                          {p.priorityScore}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daily / Weekly Timetable Cards */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">
              Daily & Weekly Timetable
            </h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {schedule.days.map((day) => (
                <div
                  key={day.date}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <div className="text-sm font-bold text-white">{day.dayLabel}</div>
                      <div className="text-[11px] text-slate-500">{day.date}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">
                      <Clock className="h-3 w-3 text-emerald-400" />
                      {day.totalHours}h
                    </span>
                  </div>

                  <div className="space-y-2">
                    {day.blocks.map((block, bIdx) => (
                      <div
                        key={bIdx}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-emerald-300">
                            {block.subject}
                          </span>
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] text-emerald-200">
                            {block.hours}h
                          </span>
                        </div>
                        <div className="mt-1 text-sm text-slate-200">{block.topic}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Saved Study Plans */}
      {savedPlans.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">Saved Study Plans</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {savedPlans.map((plan) => (
              <div
                key={plan.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSchedule(plan.schedule);
                    setInsights(plan.insights);
                  }}
                  className="text-left"
                >
                  <div className="font-semibold text-white">
                    {plan.subjects.map((s) => s.subject).join(', ')}
                  </div>
                  <div className="text-slate-500">
                    {plan.availableHours}h/day • {plan.schedule.days.length} days
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeletePlan(plan.id)}
                  aria-label="Delete saved plan"
                  className="rounded p-1 text-slate-500 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
