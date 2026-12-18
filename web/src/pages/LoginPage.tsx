import React from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  Code2,
  FileQuestion,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInDemo, authError, firebaseReady } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="grid h-1 w-full grid-cols-4">
        <div className="bg-blue-500" />
        <div className="bg-rose-500" />
        <div className="bg-amber-400" />
        <div className="bg-emerald-500" />
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-4px)] max-w-6xl flex-col justify-center px-6 py-12">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          {/* Left: Product Value Prop */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Hack Day 2026 • One Project, Five Challenges
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Mumble AI
              <span className="block bg-gradient-to-r from-blue-400 via-emerald-400 to-amber-300 bg-clip-text text-transparent">
                Student AI Workspace
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              One unified web application bringing together five essential student tools—backed by
              Firebase Authentication, Cloud Firestore, a server-side Cloud Functions AI Gateway,
              and the Google Gemini API.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { icon: Code2, title: '01 • Code Explainer', desc: 'Line-by-line help & bug fixes' },
                { icon: CalendarClock, title: '02 • Smart Study Planner', desc: 'Priority timetable & tips' },
                { icon: FileQuestion, title: '03 • Notes to Quiz', desc: 'Instant MCQ practice & scores' },
                { icon: CheckSquare, title: '04 • Team Task Tracker', desc: 'Real-time tasks & progress' },
                { icon: Briefcase, title: '05 • Job Skill Decoder', desc: 'Plain-English skill roadmaps' },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">{title}</div>
                    <div className="text-xs text-slate-400">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Sign-In Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-blue-950/20">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-white">Sign in to Workspace</h2>
              <p className="text-sm text-slate-400">
                Use your Google account to sync study plans, quizzes, team boards, and saved AI
                outputs in Firestore.
              </p>
            </div>

            {authError && (
              <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-slate-800" />
                <span className="mx-3 text-xs text-slate-500">or</span>
                <div className="flex-grow border-t border-slate-800" />
              </div>

              <button
                type="button"
                onClick={signInDemo}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                Enter Demo Sandbox Mode
              </button>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-950/70 p-3 text-xs text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                {firebaseReady
                  ? 'Firebase Auth & Firestore detected. Google Sign-In connects directly to your project.'
                  : 'Firebase keys not set in web/.env yet — Demo Sandbox Mode lets you test all five modules locally right away.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
