export type ModuleId = 'code' | 'planner' | 'quiz' | 'tasks' | 'job';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
  isDemo: boolean;
}

// --- Module 1: Code Explainer ---
export interface CodeExplainResult {
  summary: string;
  lineByLine: Array<{
    line: number;
    code: string;
    explanation: string;
  }>;
  possibleErrors: Array<{
    line: number;
    issue: string;
    fix: string;
  }>;
  improvements: string[];
  concepts: Array<{
    name: string;
    simpleExplanation: string;
  }>;
}

// --- Module 2: Smart Study Planner ---
export interface StudySubjectInput {
  id: string;
  subject: string;
  topics: string[];
  examDate: string; // YYYY-MM-DD
  difficulty: number; // 1..5
  pendingWeight: number; // 1..5
}

export interface StudyBlock {
  date: string;
  dayLabel: string;
  subject: string;
  topic: string;
  hours: number;
  priorityScore: number;
  examDate: string;
  daysRemaining: number;
}

export interface PrioritizedTopic {
  subject: string;
  topic: string;
  examDate: string;
  daysRemaining: number;
  urgency: number;
  difficulty: number;
  pendingWeight: number;
  priorityScore: number;
}

export interface DeterministicStudySchedule {
  startDate: string;
  totalHoursAllocated: number;
  priorities: PrioritizedTopic[];
  days: Array<{
    date: string;
    dayLabel: string;
    totalHours: number;
    blocks: StudyBlock[];
  }>;
}

export interface StudyPlanInsights {
  whyThisPlan: string;
  priorityReasons: Array<{
    subject: string;
    reason: string;
  }>;
  studyTips: string[];
}

export interface SavedStudyPlan {
  id: string;
  uid: string;
  subjects: StudySubjectInput[];
  availableHours: number;
  schedule: DeterministicStudySchedule;
  insights: StudyPlanInsights | null;
  createdAt: string;
}

// --- Module 3: Notes to Quiz ---
export interface QuizQuestion {
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
}

export interface GenerateQuizResult {
  questions: QuizQuestion[];
}

export interface SavedQuizAttempt {
  id: string;
  quizTitle: string;
  score: number;
  total: number;
  createdAt: string;
}

// --- Module 4: Team Task Tracker ---
export type TaskStatus = 'pending' | 'ongoing' | 'completed';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface ProjectMember {
  id: string;
  name: string;
  email: string;
}

export interface TeamProject {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  members: ProjectMember[];
  memberEmails: string[];
  memberUids: string[];
  createdAt: string;
}

export interface TeamTask {
  id: string;
  title: string;
  assigneeId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  createdAt: string;
}

// --- Module 5: Job Skill Decoder ---
export interface JobDecodeResult {
  roleSummary: string;
  technicalSkills: string[];
  softSkills: string[];
  checklist: Array<{
    skill: string;
    why: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  learnFirst: string[];
}

// --- Saved AI Runs ---
export interface SavedAiRun {
  id: string;
  uid: string;
  module: 'code' | 'planner' | 'quiz' | 'job';
  title: string;
  inputPreview: string;
  output: unknown;
  createdAt: string;
}
