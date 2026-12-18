import { z } from 'zod';

// --- Module 1: Code Explainer ---
export const CodeExplainRequestSchema = z.object({
  language: z.string().trim().min(1).max(40),
  code: z.string().trim().min(1, 'Please paste some code to explain.').max(12000),
});

export const CodeExplainResponseSchema = z.object({
  summary: z.string().min(1),
  lineByLine: z.array(
    z.object({
      line: z.number().int().positive(),
      code: z.string(),
      explanation: z.string().min(1),
    })
  ),
  possibleErrors: z.array(
    z.object({
      line: z.number().int().positive(),
      issue: z.string().min(1),
      fix: z.string().min(1),
    })
  ),
  improvements: z.array(z.string().min(1)),
  concepts: z.array(
    z.object({
      name: z.string().min(1),
      simpleExplanation: z.string().min(1),
    })
  ),
});

export type CodeExplainResponse = z.infer<typeof CodeExplainResponseSchema>;

// --- Module 2: Smart Study Planner ---
export const StudySubjectInputSchema = z.object({
  id: z.string().optional(),
  subject: z.string().trim().min(1).max(100),
  topics: z.array(z.string().trim().min(1).max(140)).min(1),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Exam date must be YYYY-MM-DD'),
  difficulty: z.number().min(1).max(5).default(3),
  pendingWeight: z.number().min(1).max(5).default(3),
});

export const StudyPlanRequestSchema = z.object({
  subjects: z.array(StudySubjectInputSchema).min(1).max(15),
  availableHoursPerDay: z.number().min(0.5).max(16),
  daysToPlan: z.number().int().min(1).max(14).default(7),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const StudyPlanInsightResponseSchema = z.object({
  whyThisPlan: z.string().min(1),
  priorityReasons: z.array(
    z.object({
      subject: z.string().min(1),
      reason: z.string().min(1),
    })
  ),
  studyTips: z.array(z.string().min(1)).min(2).max(6),
});

export type StudyPlanInsightResponse = z.infer<typeof StudyPlanInsightResponseSchema>;

// --- Module 3: Notes to Quiz ---
export const GenerateQuizRequestSchema = z.object({
  notes: z.string().trim().min(20, 'Please enter at least 20 characters of study notes.').max(20000),
  questionCount: z.number().int().min(3).max(10).default(5),
});

export const QuizQuestionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
});

export const GenerateQuizResponseSchema = z.object({
  questions: z.array(QuizQuestionSchema).min(1).max(10),
});

export type GenerateQuizResponse = z.infer<typeof GenerateQuizResponseSchema>;

// --- Module 5: Job Skill Decoder ---
export const JobDecodeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(20, 'Please paste a job or internship description (at least 20 characters).')
    .max(20000),
});

export const JobDecodeResponseSchema = z.object({
  roleSummary: z.string().min(1),
  technicalSkills: z.array(z.string().min(1)),
  softSkills: z.array(z.string().min(1)),
  checklist: z.array(
    z.object({
      skill: z.string().min(1),
      why: z.string().min(1),
      priority: z.enum(['high', 'medium', 'low']),
    })
  ),
  learnFirst: z.array(z.string().min(1)),
});

export type JobDecodeResponse = z.infer<typeof JobDecodeResponseSchema>;
