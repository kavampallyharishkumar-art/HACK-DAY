import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Cloud,
  Code2,
  Database,
  FileQuestion,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createOrSeedProject,
  listQuizAttempts,
  listStudyPlans,
  listUserAiRuns,
  saveQuizAttempt,
  saveStudyPlan,
  subscribeProjects,
  subscribeProjectTasks,
} from '../lib/storage';
import { calculateStudySchedule } from '../lib/studyScheduler';
import { createDemoTeamProject, DEMO_STUDY_SUBJECTS } from '../lib/demoData';
import { ProgressBar } from '../components/ProgressBar';
import type { SavedAiRun, SavedQuizAttempt, SavedStudyPlan, TeamProject, TeamTask } from '../types';

const MODULE_CARDS = [
  {
    id: 'code',
    badge: 'Challenge 01',
    title: 'Code Explainer',
    route: '/code-explainer',
    icon: Code2,
    accent: 'from-blue-500/20 to-indigo-500/10 border-blue-500/30 text-blue-300',
    description:
      'Paste beginner code in Python, JS, Java, or C++ for line-by-line explanations, bug hints, and core concepts.',
    cta: 'Open Explainer',
  },
  {
    id: 'planner',
    badge: 'Challenge 02',
    title: 'Smart Study Planner',
    route: '/study-planner',
    icon: CalendarClock,
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
    description:
      'Enter subjects, exam dates, and daily hours to generate a deterministic priority-weighted timetable.',
    cta: 'Plan Schedule',
  },
  {
    id: 'quiz',
    badge: 'Challenge 03',
    title: 'Notes to Quiz',
    route: '/notes-to-quiz',
    icon: FileQuestion,
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
    description:
      'Transform class notes or .txt files into interactive multiple-choice quizzes with instant explanations.',
    cta: 'Generate Quiz',
  },
  {
    id: 'tasks',
    badge: 'Challenge 04',
    title: 'Team Task Tracker',
    route: '/team-tracker',
    icon: CheckSquare,
    accent: 'from-purple-500/20 to-pink-500/10 border-purple-500/30 text-purple-300',
    description:
      'Manage student group projects, assign tasks with deadlines, track statuses, and monitor overdue work.',
    cta: 'Open Board',
  },
  {
    id: 'job',
    badge: 'Challenge 05',
    title: 'Job Skill Decoder',
    route: '/job-decoder',
    icon: Briefcase,
    accent: 'from-rose-500/20 to-red-500/10 border-rose-500/30 text-rose-300',
    description:
      'Paste any internship or job description to extract plain-English role expectations and a learn-first roadmap.',
    cta: 'Decode Role',
  },
];

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [aiRuns, setAiRuns] = useState<SavedAiRun[]>([]);
  const [studyPlans, setStudyPlans] = useState<SavedStudyPlan[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<SavedQuizAttempt[]>([]);
  const [projects, setProjects] = useState<TeamProject[]>([]);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [seededNotice, setSeededNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void listUserAiRuns(user.uid, user.isDemo).then(setAiRuns);
    void listStudyPlans(user.uid, user.isDemo).then(setStudyPlans);
    void listQuizAttempts(user.uid, user.isDemo).then(setQuizAttempts);

    const unsub = subscribeProjects(user.uid, user.isDemo, (projs) => {
      setProjects(projs);
    });
    return unsub;
  }, [user]);

  useEffect(() => {
    if (!user || projects.length === 0) {
      setTasks([]);
      return;
    }
    const unsub = subscribeProjectTasks(user.uid, user.isDemo, projects[0].id, setTasks);
    return unsub;
  }, [user, projects]);

  const handleLoadDemoWorkspace = async () => {
    if (!user) return;
    setSeeding(true);
    setSeededNotice(null);
    try {
      const { project, tasks: demoTasks } = createDemoTeamProject(user.uid);
      await createOrSeedProject(
        user.uid,
        user.isDemo,
        {
          id: project.id,
          name: project.name,
          description: project.description,
          ownerId: user.uid,
          members: project.members,
          memberEmails: project.memberEmails,
          memberUids: [user.uid],
        },
        demoTasks.map(({ title, assigneeId, status, priority, dueDate }) => ({
          title,
          assigneeId,
          status,
          priority,
          dueDate,
        }))
      );

      const schedule = calculateStudySchedule({
        subjects: DEMO_STUDY_SUBJECTS,
        availableHoursPerDay: 3,
        daysToPlan: 7,
      });

      await saveStudyPlan(user.uid, user.isDemo, {
        subjects: DEMO_STUDY_SUBJECTS,
        availableHours: 3,
        schedule,
        insights: {
          whyThisPlan:
            'Data Structures & Algorithms is scheduled first because its exam is only 4 days away and carries the highest difficulty weight.',
          priorityReasons: [
            {
              subject: 'Data Structures & Algorithms',
              reason: 'Nearest exam date (4 days) and high topic complexity.',
            },
            {
              subject: 'Database Systems',
              reason: 'Scheduled in alternating blocks to retain SQL & normalization concepts.',
            },
          ],
          studyTips: [
            'Practice tracing BFS/DFS and DP tables on paper before coding.',
            'Review SQL join examples right after reading normalization rules.',
          ],
        },
      });

      await saveQuizAttempt(user.uid, user.isDemo, {
        quizTitle: 'Operating Systems — Scheduling & Deadlocks',
        score: 4,
        total: 5,
        answers: { 0: 0, 1: 1, 2: 2, 3: 2, 4: 1 },
      });

      const [runs, plans, attempts] = await Promise.all([
        listUserAiRuns(user.uid, user.isDemo),
        listStudyPlans(user.uid, user.isDemo),
        listQuizAttempts(user.uid, user.isDemo),
      ]);
      setAiRuns(runs);
      setStudyPlans(plans);
      setQuizAttempts(attempts);
      setSeededNotice('Sample study plan, quiz score, and team sprint board loaded!');
    } finally {
      setSeeding(false);
    }
  };

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const teamProgress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Sparkles className="h-3.5 w-3.5" />
            Unified Student Workspace
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Welcome back, {user?.displayName.split(' ')[0]}
          </h1>
          <p className="max-w-2xl text-sm text-slate-300">
            All five Hack Day 2026 challenges share one login, one Firestore data layer, and one
            server-side Gemini AI Gateway.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleLoadDemoWorkspace()}
          disabled={seeding}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {seeding ? 'Loading Demo Data...' : 'Load Demo Data'}
        </button>
      </div>

      {seededNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{seededNotice}</span>
        </div>
      )}

      {/* Workspace Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs font-medium text-slate-400">Saved AI Outputs</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">{aiRuns.length}</div>
          <div className="mt-1 text-xs text-slate-500">Code, Quiz & Job runs</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs font-medium text-slate-400">Study Plans Saved</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">{studyPlans.length}</div>
          <div className="mt-1 text-xs text-slate-500">Deterministic timetables</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs font-medium text-slate-400">Quiz Attempts</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {quizAttempts.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {quizAttempts[0]
              ? `Latest: ${quizAttempts[0].score}/${quizAttempts[0].total}`
              : 'No attempts recorded yet'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <ProgressBar
            percent={teamProgress}
            label={projects[0] ? projects[0].name : 'Team Sprint Progress'}
            sublabel={tasks.length ? `${completedTasks}/${tasks.length} tasks` : '0 tasks'}
          />
          <div className="mt-2 text-xs text-slate-500">
            {projects.length} active team {projects.length === 1 ? 'project' : 'projects'}
          </div>
        </div>
      </div>

      {/* Five Module Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Five Integrated Modules</h2>
          <span className="text-xs text-slate-400">Select a challenge module to start</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.id}
                to={card.route}
                className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700 hover:bg-slate-900"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border bg-gradient-to-br px-2.5 py-1 text-xs font-semibold ${card.accent}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {card.badge}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-400">{card.description}</p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
                  {card.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Google Ecosystem Architecture Strip */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-blue-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">Google Ecosystem Stack</h3>
              <p className="text-xs text-slate-400">
                Server-side Gemini API key protection via Cloud Functions / Cloud Run & Secret
                Manager
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { icon: Sparkles, label: 'Google AI Studio • Gemini API' },
              { icon: Database, label: 'Firebase Auth & Firestore' },
              { icon: Cloud, label: 'Cloud Functions & Hosting' },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-slate-200"
              >
                <Icon className="h-3.5 w-3.5 text-emerald-400" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
