import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Code2,
  History,
  Lightbulb,
  Play,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { callAiGateway, GatewayUnavailableError } from '../lib/api';
import { DEMO_CODE_EXPLAIN_FALLBACK, DEMO_CODE_SAMPLE } from '../lib/demoData';
import { listUserAiRuns, saveUserAiRun } from '../lib/storage';
import {
  EmptyPanel,
  ErrorAlert,
  LoadingPanel,
  OfflinePreviewBadge,
} from '../components/StatusViews';
import type { CodeExplainResult, SavedAiRun } from '../types';

const LANGUAGES = ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C'];

export const CodeExplainer: React.FC = () => {
  const { user } = useAuth();
  const [language, setLanguage] = useState('Python');
  const [code, setCode] = useState(DEMO_CODE_SAMPLE.code);
  const [result, setResult] = useState<CodeExplainResult | null>(null);
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gatewayDown, setGatewayDown] = useState(false);
  const [history, setHistory] = useState<SavedAiRun[]>([]);

  useEffect(() => {
    if (!user) return;
    void listUserAiRuns(user.uid, user.isDemo, 'code').then(setHistory);
  }, [user]);

  const handleLoadSample = () => {
    setLanguage(DEMO_CODE_SAMPLE.language);
    setCode(DEMO_CODE_SAMPLE.code);
    setError(null);
    setGatewayDown(false);
  };

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!code.trim()) {
      setError('Please paste a code snippet first.');
      return;
    }

    setLoading(true);
    setError(null);
    setGatewayDown(false);
    setIsOfflinePreview(false);

    try {
      const { data } = await callAiGateway<CodeExplainResult>(
        '/api/ai/code-explain',
        { language, code },
        user.isDemo
      );
      setResult(data);
      const saved = await saveUserAiRun(user.uid, user.isDemo, {
        module: 'code',
        title: `${language} snippet (${code.split(/\r?\n/).length} lines)`,
        inputPreview: code.slice(0, 120),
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

  const handlePreviewOfflineSample = () => {
    setLanguage(DEMO_CODE_SAMPLE.language);
    setCode(DEMO_CODE_SAMPLE.code);
    setResult(DEMO_CODE_EXPLAIN_FALLBACK);
    setIsOfflinePreview(true);
    setError(null);
    setGatewayDown(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Code2 className="h-4 w-4" />
            Challenge 01 • Beginner Tutor
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Code Explainer for Beginners
          </h1>
          <p className="text-sm text-slate-400">
            Paste any snippet to get a simple summary, line-by-line walkthrough, possible bugs, and
            key concepts.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Load Buggy Sample
        </button>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleExplain}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            Language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-slate-500">{code.split(/\r?\n/).length} lines</span>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={9}
          spellCheck={false}
          placeholder="Paste your programming code here..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            Sent securely to `/api/ai/code-explain` (Gemini key stays server-side).
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            {loading ? 'Explaining...' : 'Explain Code'}
          </button>
        </div>
      </form>

      {error && (
        <ErrorAlert
          message={error}
          onUseOfflineSample={gatewayDown ? handlePreviewOfflineSample : undefined}
        />
      )}

      {loading && <LoadingPanel label="Analyzing code line-by-line with Gemini..." />}

      {!loading && !result && !error && (
        <EmptyPanel
          title="Ready to break down your code"
          description="Click Explain Code above to see a plain-English summary, line-by-line explanation, potential bugs, and concepts."
        />
      )}

      {!loading && result && (
        <div className="space-y-6">
          {isOfflinePreview && (
            <div>
              <OfflinePreviewBadge />
            </div>
          )}

          {/* Summary */}
          <div className="rounded-2xl border border-blue-500/30 bg-blue-950/20 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Simple Summary
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">{result.summary}</p>
          </div>

          {/* Line-by-Line */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-4 font-display text-base font-bold text-white">
              Line-by-Line Walkthrough
            </h2>
            <div className="space-y-2.5">
              {result.lineByLine.map((item, idx) => (
                <div
                  key={`${item.line}-${idx}`}
                  className="grid gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 p-3 md:grid-cols-12 md:items-start"
                >
                  <div className="flex items-center gap-2 md:col-span-5">
                    <span className="inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs text-slate-400">
                      {item.line}
                    </span>
                    <code className="overflow-x-auto font-mono text-xs text-blue-200">
                      {item.code || '(blank line)'}
                    </code>
                  </div>
                  <p className="text-sm text-slate-300 md:col-span-7">{item.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Possible Errors & Improvements */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-3 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400" />
                <h2 className="font-display text-base font-bold text-white">
                  Possible Errors & Fixes
                </h2>
              </div>
              {result.possibleErrors.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  No obvious syntax or logic bugs spotted.
                </div>
              ) : (
                <div className="space-y-3">
                  {result.possibleErrors.map((errItem, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-rose-500/20 bg-rose-950/20 p-3.5 text-sm"
                    >
                      <div className="text-xs font-semibold text-rose-300">
                        Line {errItem.line}
                      </div>
                      <p className="mt-1 text-slate-200">{errItem.issue}</p>
                      <p className="mt-2 rounded-lg bg-slate-950/80 p-2 text-xs text-emerald-300">
                        <span className="font-semibold">Suggested fix:</span> {errItem.fix}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-base font-bold text-white">
                    Suggested Improvements
                  </h2>
                </div>
                <ul className="space-y-2 text-sm text-slate-300">
                  {result.improvements.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  <h2 className="font-display text-base font-bold text-white">
                    Beginner Concepts Used
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {result.concepts.map((concept, idx) => (
                    <div key={idx} className="rounded-xl bg-slate-950/70 p-3">
                      <div className="text-xs font-semibold text-emerald-300">{concept.name}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {concept.simpleExplanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Saved Runs */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <History className="h-4 w-4 text-slate-400" />
            Recent Saved Explanations
          </div>
          <div className="flex flex-wrap gap-2">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setResult(item.output as CodeExplainResult);
                  setIsOfflinePreview(false);
                }}
                className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-blue-500/40 hover:text-white"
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
