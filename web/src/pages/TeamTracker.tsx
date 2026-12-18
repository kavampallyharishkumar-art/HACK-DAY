import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  FolderPlus,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { addDaysIso, createDemoTeamProject } from '../lib/demoData';
import {
  addProjectTask,
  createOrSeedProject,
  deleteProjectTask,
  subscribeProjects,
  subscribeProjectTasks,
  updateProjectMembers,
  updateProjectTask,
} from '../lib/storage';
import { ProgressBar } from '../components/ProgressBar';
import { EmptyPanel } from '../components/StatusViews';
import type { TaskPriority, TaskStatus, TeamProject, TeamTask } from '../types';

export const TeamTracker: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<TeamProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');

  // Create Project form
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);

  // Add Member form
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');

  // Add Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState(addDaysIso(2));

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeProjects(user.uid, user.isDemo, (projs) => {
      setProjects(projs);
      setSelectedProjectId((current) => {
        if (current && projs.some((p) => p.id === current)) return current;
        return projs[0]?.id ?? null;
      });
    });
    return unsub;
  }, [user]);

  const activeProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  useEffect(() => {
    if (!user || !activeProject) {
      setTasks([]);
      return;
    }
    if (!taskAssignee && activeProject.members[0]) {
      setTaskAssignee(activeProject.members[0].id);
    }
    const unsub = subscribeProjectTasks(user.uid, user.isDemo, activeProject.id, setTasks);
    return unsub;
  }, [user, activeProject?.id]);

  const handleSeedDemoProject = async () => {
    if (!user) return;
    const { project, tasks: demoTasks } = createDemoTeamProject(user.uid);
    const created = await createOrSeedProject(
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
    setSelectedProjectId(created.id);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newProjectName.trim()) return;
    const created = await createOrSeedProject(user.uid, user.isDemo, {
      name: newProjectName.trim(),
      ownerId: user.uid,
      members: [
        {
          id: user.uid,
          name: user.displayName,
          email: user.email || 'owner@mumble.ai',
        },
      ],
      memberEmails: [user.email?.toLowerCase() || 'owner@mumble.ai'],
      memberUids: [user.uid],
    });
    setNewProjectName('');
    setShowNewProject(false);
    setSelectedProjectId(created.id);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeProject || !memberName.trim() || !memberEmail.trim()) return;
    const nextMembers = [
      ...activeProject.members,
      {
        id: `m-${Date.now()}`,
        name: memberName.trim(),
        email: memberEmail.trim().toLowerCase(),
      },
    ];
    await updateProjectMembers(user.uid, user.isDemo, activeProject.id, nextMembers);
    setMemberName('');
    setMemberEmail('');
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeProject || !taskTitle.trim()) return;
    await addProjectTask(user.uid, user.isDemo, activeProject.id, {
      title: taskTitle.trim(),
      assigneeId: taskAssignee || activeProject.members[0]?.id || user.uid,
      status: 'pending',
      priority: taskPriority,
      dueDate: taskDueDate,
    });
    setTaskTitle('');
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const ongoingCount = tasks.filter((t) => t.status === 'ongoing').length;
  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const overdueCount = tasks.filter(
    (t) => t.status !== 'completed' && t.dueDate < todayIso
  ).length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const visibleTasks =
    statusFilter === 'all' ? tasks : tasks.filter((t) => t.status === statusFilter);

  const memberNameById = (id: string) =>
    activeProject?.members.find((m) => m.id === id)?.name || 'Unassigned';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-400">
            <CheckSquare className="h-4 w-4" />
            Challenge 04 • Real-time Firestore Board
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Team Task Tracker</h1>
          <p className="text-sm text-slate-400">
            Create student projects, invite teammates, assign deadlines, and track live progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleSeedDemoProject()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Load Demo Sprint
          </button>
          <button
            type="button"
            onClick={() => setShowNewProject((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-purple-500"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Project
          </button>
        </div>
      </div>

      {/* Create Project Inline Card */}
      {showNewProject && (
        <form
          onSubmit={(e) => void handleCreateProject(e)}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-500/30 bg-slate-900/80 p-4"
        >
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="Project name (e.g., Robotics Lab Sprint)"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500"
          >
            Create Project
          </button>
        </form>
      )}

      {/* Project Tabs */}
      {projects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProjectId(p.id)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                p.id === activeProject?.id
                  ? 'border-purple-500/50 bg-purple-500/15 text-purple-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {!activeProject ? (
        <EmptyPanel
          title="No team project selected"
          description="Create a new project or click Load Demo Sprint to preview a student hackathon board with tasks and progress."
          action={
            <button
              type="button"
              onClick={() => void handleSeedDemoProject()}
              className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500"
            >
              Create Sample Team Board
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Progress & Status Overview */}
          <div className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">{activeProject.name}</h2>
                {overdueCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {overdueCount} overdue
                  </span>
                )}
              </div>
              <ProgressBar
                percent={progress}
                label="Overall Project Completion"
                sublabel={`${completedCount} of ${tasks.length} completed (${progress}%)`}
                colorClass="bg-purple-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 lg:col-span-5">
              <div className="rounded-xl bg-slate-950/70 p-3 text-center">
                <div className="text-[11px] text-slate-400">Pending</div>
                <div className="mt-1 font-display text-xl font-bold text-amber-300">
                  {pendingCount}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 p-3 text-center">
                <div className="text-[11px] text-slate-400">Ongoing</div>
                <div className="mt-1 font-display text-xl font-bold text-blue-300">
                  {ongoingCount}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 p-3 text-center">
                <div className="text-[11px] text-slate-400">Completed</div>
                <div className="mt-1 font-display text-xl font-bold text-emerald-300">
                  {completedCount}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Members + Add Task */}
            <div className="space-y-5 lg:col-span-4">
              {/* Team Members */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Users className="h-4 w-4 text-purple-400" />
                  Team Members ({activeProject.members.length})
                </div>

                <div className="space-y-1.5">
                  {activeProject.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-200">{m.name}</span>
                      <span className="truncate text-slate-500">{m.email}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={(e) => void handleAddMember(e)} className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Add Member
                  </div>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Name"
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Email"
                      className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </form>
              </div>

              {/* Add Task Form */}
              <form
                onSubmit={(e) => void handleAddTask(e)}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Plus className="h-4 w-4 text-purple-400" />
                  Add Task
                </div>

                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Task title..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[11px] text-slate-400">
                    Assignee
                    <select
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                    >
                      {activeProject.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] text-slate-400">
                    Priority
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-[11px] text-slate-400">
                  Deadline
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500"
                >
                  Create Task
                </button>
              </form>
            </div>

            {/* Right Column: Task List */}
            <div className="space-y-3 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white">
                  Project Tasks ({visibleTasks.length})
                </h3>
                <div className="flex gap-1.5 text-xs">
                  {(['all', 'pending', 'ongoing', 'completed'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-lg px-2.5 py-1 capitalize transition ${
                        statusFilter === status
                          ? 'bg-purple-500/20 text-purple-200 ring-1 ring-purple-500/40'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {visibleTasks.length === 0 ? (
                <EmptyPanel
                  title="No tasks in this view"
                  description="Add a task on the left or switch your status filter."
                />
              ) : (
                <div className="space-y-2.5">
                  {visibleTasks.map((task) => {
                    const isOverdue = task.status !== 'completed' && task.dueDate < todayIso;
                    return (
                      <div
                        key={task.id}
                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                          isOverdue
                            ? 'border-rose-500/40 bg-rose-950/15'
                            : 'border-slate-800 bg-slate-900/60'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                task.status === 'completed'
                                  ? 'text-slate-400 line-through'
                                  : 'text-white'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                task.priority === 'high'
                                  ? 'bg-rose-500/15 text-rose-300'
                                  : task.priority === 'medium'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {task.priority}
                            </span>
                            {isOverdue && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                                <AlertTriangle className="h-3 w-3" />
                                Overdue
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            Assigned to{' '}
                            <span className="font-medium text-slate-200">
                              {memberNameById(task.assigneeId)}
                            </span>{' '}
                            • Due <span className="font-mono">{task.dueDate}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              void updateProjectTask(
                                user!.uid,
                                user!.isDemo,
                                activeProject.id,
                                task.id,
                                { status: e.target.value as TaskStatus }
                              )
                            }
                            aria-label={`Status for ${task.title}`}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white focus:border-purple-500 focus:outline-none"
                          >
                            <option value="pending">Pending</option>
                            <option value="ongoing">Ongoing</option>
                            <option value="completed">Completed</option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              void deleteProjectTask(
                                user!.uid,
                                user!.isDemo,
                                activeProject.id,
                                task.id
                              )
                            }
                            aria-label={`Delete ${task.title}`}
                            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-rose-950/40 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
