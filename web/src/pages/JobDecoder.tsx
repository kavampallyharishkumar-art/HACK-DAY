import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  Cpu,
  History,
  ListChecks,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { callAiGateway, GatewayUnavailableError } from '../lib/api';
import { DEMO_JOB_FALLBACK, DEMO_JOB_SAMPLE } from '../lib/demoData';
import { listUserAiRuns, saveUserAiRun } from '../lib/storage';
import {
  EmptyPanel,
  ErrorAlert,
  LoadingPanel,
  OfflinePreviewBadge,
} from '../components/StatusViews';
import type { JobDecodeResult, SavedAiRun } from '../types';

export const JobDecoder: React.FC = () => {
  const { user } = useAuth();
  const [description, setDescription] = useState(DEMO_JOB_SAMPLE);
  const [result, setResult] = useState<JobDecodeResult | null>(null);
  const [checkedSkills, setCheckedSkills] = useState<Record<string, boolean>>({});
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gatewayDown, setGatewayDown] = useState(false);
  const [history, setHistory] = useState<SavedAiRun[]>([]);

  useEffect(() => {
    if (!user) return;
    void listUserAiRuns(user.uid, user.isDemo, 'job').then(setHistory);
  }, [user]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (description.trim().length < 20) {
      setError('Please paste a job or internship description (at least 20 characters).');
      return;
    }

    setLoading(true);
    setError(null);
    setGatewayDown(false);
    setIsOfflinePreview(false);

    try {
      const { data } = await callAiGateway<JobDecodeResult>(
        '/api/ai/job-decode',
        { description },
        user.isDemo
      );
      setResult(data);
      setCheckedSkills({});
      const saved = await saveUserAiRun(user.uid, user.isDemo, {
        module: 'job',
        title: description.split(/\r?\n/)[0].slice(0, 60) || 'Decoded Job Role',
        inputPreview: description.slice(0, 120),
        output: data,
      });
      setHistory((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)].slice(0, 10));
    } catch (err) {
      setGatewayDown(err instanceof GatewayUnavailableError);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewOffline = () => {
    setDescription(DEMO_JOB_SAMPLE);
    setResult(DEMO_JOB_FALLBACK);
    setCheckedSkills({});
    setIsOfflinePreview(true);
    setError(null);
    setGatewayDown(false);
  };

  const toggleSkill = (skill: string) => {
    setCheckedSkills((prev) => ({ ...prev, [skill]: !prev[skill] }));
  };

  const completedChecklist = result
    ? result.checklist.filter((c) => checkedSkills[c.skill]).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-400">
            <Briefcase className="h-4 w-4" />
            Challenge 05 • Career Clarity
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Job Skill Decoder</h1>
          <p className="text-sm text-slate-400">
            Paste any internship or job posting to translate corporate jargon into clear role
            expectations and a beginner-friendly learning roadmap.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDescription(DEMO_JOB_SAMPLE);
            setError(null);
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Load Sample Internship JD
        </button>
      </div>

      {/* Form */}
      <form
        onSubmit={handleAnalyze}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={8}
          placeholder="Paste a job or internship description here..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-rose-500 focus:outline-none"
        />

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Analyzed via `/api/ai/job-decode`
          </span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:opacity-60"
          >
            <Compass className="h-4 w-4" />
            {loading ? 'Analyzing Description...' : 'Analyze Job Skills'}
          </button>
        </div>
      </form>

      {error && (
        <ErrorAlert
          message={error}
          onUseOfflineSample={gatewayDown ? handlePreviewOffline : undefined}
        />
      )}

      {loading && <LoadingPanel label="Decoding required skills & learning roadmap..." />}

      {!loading && !result && !error && (
        <EmptyPanel
          title="Decode any job or internship posting"
          description="Click Analyze Job Skills above to extract technical skills, soft skills, and what to learn first."
        />
      )}

      {!loading && result && (
        <div className="space-y-6">
          {isOfflinePreview && (
            <div>
              <OfflinePreviewBadge />
            </div>
          )}

          {/* Role Summary & Learn First */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 lg:col-span-7">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                Simple Role Explanation
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-100">{result.roleSummary}</p>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-4 w-4" />
                Start Here — Learn First
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-100">
                {result.learnFirst.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono text-xs font-bold text-amber-300">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Skills Chips */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-blue-400" />
                <h2 className="font-display text-base font-bold text-white">Technical Skills</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.technicalSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-400" />
                <h2 className="font-display text-base font-bold text-white">Soft Skills</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.softSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Learning Checklist */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-rose-400" />
                <h2 className="font-display text-base font-bold text-white">
                  Beginner Learning Checklist
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                {completedChecklist} / {result.checklist.length} checked
              </span>
            </div>

            <div className="space-y-2.5">
              {result.checklist.map((item) => {
                const checked = Boolean(checkedSkills[item.skill]);
                return (
                  <button
                    key={item.skill}
                    type="button"
                    onClick={() => toggleSkill(item.skill)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                      checked
                        ? 'border-emerald-500/40 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          checked ? 'text-emerald-400' : 'text-slate-600'
                        }`}
                      />
                      <div>
                        <div
                          className={`text-sm font-semibold ${
                            checked ? 'text-slate-400 line-through' : 'text-white'
                          }`}
                        >
                          {item.skill}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{item.why}</p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        item.priority === 'high'
                          ? 'bg-rose-500/15 text-rose-300'
                          : item.priority === 'medium'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <History className="h-4 w-4 text-slate-400" />
            Recent Decoded Roles
          </div>
          <div className="flex flex-wrap gap-2">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setResult(item.output as JobDecodeResult);
                  setIsOfflinePreview(false);
                }}
                className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-rose-500/40 hover:text-white"
              >
                <div className="font-semibold">{item.title}</div>
                <div className="max-w-[220px] truncate text-slate-500">{item.inputPreview}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
