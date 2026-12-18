import React, { useEffect, useState } from 'react';
import { ref, uploadBytes } from 'firebase/storage';
import {
  CheckCircle2,
  FileQuestion,
  FileText,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { callAiGateway, GatewayUnavailableError } from '../lib/api';
import { storage } from '../lib/firebase';
import { DEMO_NOTES_SAMPLE, DEMO_QUIZ_FALLBACK } from '../lib/demoData';
import { listQuizAttempts, saveQuizAttempt, saveUserAiRun } from '../lib/storage';
import {
  EmptyPanel,
  ErrorAlert,
  LoadingPanel,
  OfflinePreviewBadge,
} from '../components/StatusViews';
import type { GenerateQuizResult, SavedQuizAttempt } from '../types';

export const NotesToQuiz: React.FC = () => {
  const { user } = useAuth();
  const [notes, setNotes] = useState(DEMO_NOTES_SAMPLE);
  const [questionCount, setQuestionCount] = useState(5);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GenerateQuizResult | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gatewayDown, setGatewayDown] = useState(false);
  const [attempts, setAttempts] = useState<SavedQuizAttempt[]>([]);

  useEffect(() => {
    if (!user) return;
    void listQuizAttempts(user.uid, user.isDemo).then(setAttempts);
  }, [user]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setNotes(text.slice(0, 20000));
    setUploadedFileName(file.name);

    if (user && !user.isDemo && storage) {
      try {
        const storageRef = ref(storage, `notes/${user.uid}/${Date.now()}-${file.name}`);
        await uploadBytes(storageRef, file);
      } catch {
        // Optional Storage backup; never block quiz generation
      }
    }
  };

  const resetQuizState = (nextQuiz: GenerateQuizResult, offline: boolean) => {
    setQuiz(nextQuiz);
    setAnswers({});
    setRevealed({});
    setSubmitted(false);
    setIsOfflinePreview(offline);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (notes.trim().length < 20) {
      setError('Please enter at least 20 characters of study notes.');
      return;
    }

    setLoading(true);
    setError(null);
    setGatewayDown(false);

    try {
      const { data } = await callAiGateway<GenerateQuizResult>(
        '/api/ai/generate-quiz',
        { notes, questionCount },
        user.isDemo
      );
      resetQuizState(data, false);
      await saveUserAiRun(user.uid, user.isDemo, {
        module: 'quiz',
        title: uploadedFileName || `Quiz (${data.questions.length} MCQs)`,
        inputPreview: notes.slice(0, 120),
        output: data,
      });
    } catch (err) {
      setGatewayDown(err instanceof GatewayUnavailableError);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewOffline = () => {
    setNotes(DEMO_NOTES_SAMPLE);
    resetQuizState(DEMO_QUIZ_FALLBACK, true);
    setError(null);
    setGatewayDown(false);
  };

  const handleSubmitQuiz = async () => {
    if (!quiz || !user) return;
    const nextRevealed: Record<number, boolean> = {};
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      nextRevealed[idx] = true;
      if (answers[idx] === q.correctIndex) score++;
    });
    setRevealed(nextRevealed);
    setSubmitted(true);

    const saved = await saveQuizAttempt(user.uid, user.isDemo, {
      quizTitle: uploadedFileName || notes.split(/\r?\n/)[0].slice(0, 60) || 'Practice Quiz',
      score,
      total: quiz.questions.length,
      answers,
    });
    setAttempts((prev) => [saved, ...prev].slice(0, 10));
  };

  const totalAnswered = Object.keys(answers).length;
  const currentScore = quiz
    ? quiz.questions.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <FileQuestion className="h-4 w-4" />
            Challenge 03 • Active Recall
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Notes to Quiz</h1>
          <p className="text-sm text-slate-400">
            Paste lecture notes or upload a <code className="text-xs text-amber-300">.txt</code>{' '}
            file to generate interactive multiple-choice questions with explanations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNotes(DEMO_NOTES_SAMPLE);
            setUploadedFileName(null);
            setError(null);
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Load Sample Notes
        </button>
      </div>

      {/* Notes Input */}
      <form
        onSubmit={handleGenerate}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50">
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            <span>{uploadedFileName ? `Loaded: ${uploadedFileName}` : 'Upload .txt / .md notes'}</span>
            <input
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            Questions
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value={3}>3 MCQs</option>
              <option value={5}>5 MCQs</option>
              <option value={7}>7 MCQs</option>
              <option value={10}>10 MCQs</option>
            </select>
          </label>
        </div>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={7}
          placeholder="Paste your class notes, textbook summary, or study guide here..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
        />

        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <FileText className="h-3.5 w-3.5" />
            {notes.trim().length} characters
          </span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Generating Quiz...' : 'Generate Quiz'}
          </button>
        </div>
      </form>

      {error && (
        <ErrorAlert
          message={error}
          onUseOfflineSample={gatewayDown ? handlePreviewOffline : undefined}
        />
      )}

      {loading && <LoadingPanel label="Transforming notes into multiple-choice questions..." />}

      {!loading && !quiz && !error && (
        <EmptyPanel
          title="Turn your notes into a practice test"
          description="Click Generate Quiz above to create 5 interactive multiple-choice questions with instant explanations."
        />
      )}

      {!loading && quiz && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-bold text-white">
                Practice Quiz ({quiz.questions.length} Questions)
              </h2>
              {isOfflinePreview && <OfflinePreviewBadge />}
            </div>

            {submitted && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-bold text-emerald-200">
                Score: {currentScore} / {quiz.questions.length} (
                {Math.round((currentScore / quiz.questions.length) * 100)}%)
              </div>
            )}
          </div>

          <div className="space-y-4">
            {quiz.questions.map((q, qIdx) => {
              const selected = answers[qIdx];
              const isRevealed = Boolean(revealed[qIdx]);
              const isCorrect = selected === q.correctIndex;

              return (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-white">
                      <span className="mr-2 font-mono text-amber-400">Q{qIdx + 1}.</span>
                      {q.question}
                    </h3>
                    {selected !== undefined && !isRevealed && (
                      <button
                        type="button"
                        onClick={() => setRevealed((prev) => ({ ...prev, [qIdx]: true }))}
                        className="shrink-0 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                      >
                        Check Answer
                      </button>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isAnswer = q.correctIndex === optIdx;

                      let btnStyle =
                        'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700';
                      if (isRevealed) {
                        if (isAnswer) {
                          btnStyle = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';
                        } else if (isChosen && !isAnswer) {
                          btnStyle = 'border-rose-500/60 bg-rose-500/15 text-rose-200';
                        }
                      } else if (isChosen) {
                        btnStyle = 'border-amber-400 bg-amber-500/15 text-amber-100';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isRevealed}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                          }
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${btnStyle}`}
                        >
                          <span>
                            <span className="mr-2 font-mono text-xs opacity-70">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </span>
                          {isRevealed && isAnswer && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          )}
                          {isRevealed && isChosen && !isAnswer && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isRevealed && (
                    <div
                      className={`rounded-xl border p-3 text-xs leading-relaxed ${
                        isCorrect
                          ? 'border-emerald-500/30 bg-emerald-950/25 text-emerald-200'
                          : 'border-amber-500/30 bg-amber-950/25 text-amber-100'
                      }`}
                    >
                      <span className="font-semibold">
                        {isCorrect ? 'Correct! ' : `Correct answer: ${String.fromCharCode(65 + q.correctIndex)}. `}
                      </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <span className="text-xs text-slate-400">
                Answered {totalAnswered} of {quiz.questions.length} questions
              </span>
              <button
                type="button"
                onClick={() => void handleSubmitQuiz()}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                Submit Quiz & Grade
              </button>
            </div>
          )}
        </div>
      )}

      {/* Recent Attempts */}
      {attempts.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">Recent Quiz Attempts</h3>
          <div className="flex flex-wrap gap-2">
            {attempts.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-white">{a.quizTitle}</span>
                <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-emerald-300">
                  {a.score}/{a.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
