import { GoogleGenAI } from '@google/genai';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import { ZodSchema } from 'zod';
import {
  CodeExplainRequestSchema,
  CodeExplainResponseSchema,
  GenerateQuizRequestSchema,
  GenerateQuizResponseSchema,
  JobDecodeRequestSchema,
  JobDecodeResponseSchema,
  StudyPlanInsightResponseSchema,
  StudyPlanRequestSchema,
} from './schemas';
import {
  buildCodeExplainPrompt,
  buildGenerateQuizPrompt,
  buildJobDecodePrompt,
  buildStudyPlanInsightPrompt,
} from './prompts';
import { calculateStudySchedule } from './studyScheduler';

export interface AuthedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    isDemo?: boolean;
  };
}

let adminInitialized = false;

export function ensureFirebaseAdmin(): boolean {
  if (adminInitialized) return true;
  if (admin.apps.length > 0) {
    adminInitialized = true;
    return true;
  }
  try {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
    admin.initializeApp(projectId ? { projectId } : undefined);
    adminInitialized = true;
    return true;
  } catch (err) {
    console.warn('[Mumble AI Gateway] Firebase Admin not initialized:', (err as Error).message);
    return false;
  }
}

export function stripMarkdownJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  return trimmed;
}

export async function generateStructuredJson<T>(params: {
  apiKey: string;
  model: string;
  prompt: string;
  schema: ZodSchema<T>;
  temperature?: number;
}): Promise<T> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const temperature = params.temperature ?? 0.25;

  let lastError: Error | null = null;
  let promptToSend = params.prompt;

  // Retry once on invalid JSON or schema mismatch
  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await ai.models.generateContent({
      model: params.model,
      contents: promptToSend,
      config: {
        temperature,
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text ?? '';
    const cleaned = stripMarkdownJsonFences(rawText);

    try {
      const parsed = JSON.parse(cleaned);
      const validated = params.schema.safeParse(parsed);
      if (validated.success) {
        return validated.data;
      }
      lastError = new Error(
        `Schema validation failed: ${validated.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ')}`
      );
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Failed to parse JSON response');
    }

    if (attempt === 1) {
      promptToSend = `${params.prompt}\n\nIMPORTANT RETRY NOTE: Your previous output failed validation (${lastError.message}). Return ONLY valid JSON matching the exact schema, with no markdown fences.`;
    }
  }

  throw lastError ?? new Error('AI response could not be validated.');
}

async function saveAiRun(params: {
  uid: string;
  module: 'code' | 'planner' | 'quiz' | 'job';
  input: unknown;
  output: unknown;
}): Promise<string | null> {
  if (!ensureFirebaseAdmin()) return null;
  try {
    const ref = await admin.firestore().collection('aiRuns').add({
      uid: params.uid,
      module: params.module,
      input: params.input,
      output: params.output,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.warn('[Mumble AI Gateway] Skipping Firestore aiRuns write:', (err as Error).message);
    return null;
  }
}

export function createAiGatewayApp(options?: { getGeminiKey?: () => string | undefined }) {
  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: '1mb' }));

  const verifyAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      res.status(401).json({ error: 'Missing Authorization Bearer token.' });
      return;
    }

    if (process.env.ALLOW_DEMO_AUTH === 'true' && token === 'demo-token') {
      req.user = { uid: 'demo-student', email: 'demo@mumble.ai', isDemo: true };
      next();
      return;
    }

    if (!ensureFirebaseAdmin()) {
      res.status(503).json({
        error: 'Firebase Admin is not configured on the server. Enable ALLOW_DEMO_AUTH=true only for local testing.',
      });
      return;
    }

    try {
      const decoded = await admin.auth().verifyIdToken(token);
      req.user = { uid: decoded.uid, email: decoded.email };
      next();
    } catch (err) {
      console.error('[Auth Error]', err);
      res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
    }
  };

  const resolveGeminiConfig = () => {
    const apiKey = options?.getGeminiKey?.() || process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    return { apiKey, model };
  };

  app.get('/api/health', (_req, res) => {
    const { apiKey, model } = resolveGeminiConfig();
    res.json({
      ok: true,
      service: 'mumble-ai-gateway',
      geminiConfigured: Boolean(apiKey),
      model,
    });
  });

  app.post('/api/ai/code-explain', verifyAuth, async (req: AuthedRequest, res: Response) => {
    const parsedBody = CodeExplainRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid request' });
      return;
    }

    const { apiKey, model } = resolveGeminiConfig();
    if (!apiKey) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    try {
      const prompt = buildCodeExplainPrompt(parsedBody.data.language, parsedBody.data.code);
      const output = await generateStructuredJson({
        apiKey,
        model,
        prompt,
        schema: CodeExplainResponseSchema,
        temperature: 0.2,
      });

      const runId = req.user && !req.user.isDemo
        ? await saveAiRun({
            uid: req.user.uid,
            module: 'code',
            input: { language: parsedBody.data.language, code: parsedBody.data.code },
            output,
          })
        : null;

      res.json({ data: output, runId });
    } catch (err) {
      console.error('[code-explain error]', err);
      res.status(502).json({ error: (err as Error).message || 'Failed to explain code.' });
    }
  });

  app.post('/api/ai/study-plan', verifyAuth, async (req: AuthedRequest, res: Response) => {
    const parsedBody = StudyPlanRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid request' });
      return;
    }

    const schedule = calculateStudySchedule(parsedBody.data);
    const { apiKey, model } = resolveGeminiConfig();

    let insights = null;
    if (apiKey) {
      try {
        const prioritiesSummary = schedule.priorities
          .slice(0, 8)
          .map(
            (p) =>
              `- ${p.subject} / ${p.topic} (exam ${p.examDate}, ${p.daysRemaining}d left, score ${p.priorityScore})`
          )
          .join('\n');

        const schedulePreview = schedule.days
          .slice(0, 3)
          .map(
            (d) =>
              `${d.dayLabel}: ${d.blocks.map((b) => `${b.subject} - ${b.topic} (${b.hours}h)`).join(', ')}`
          )
          .join('\n');

        const prompt = buildStudyPlanInsightPrompt({
          availableHoursPerDay: parsedBody.data.availableHoursPerDay,
          prioritiesSummary,
          schedulePreview,
        });

        insights = await generateStructuredJson({
          apiKey,
          model,
          prompt,
          schema: StudyPlanInsightResponseSchema,
          temperature: 0.3,
        });
      } catch (err) {
        console.warn('[study-plan AI insights fallback]', (err as Error).message);
      }
    }

    let planId: string | null = null;
    if (req.user && !req.user.isDemo && ensureFirebaseAdmin()) {
      try {
        const planRef = await admin.firestore().collection('studyPlans').add({
          uid: req.user.uid,
          subjects: parsedBody.data.subjects,
          availableHours: parsedBody.data.availableHoursPerDay,
          schedule,
          insights,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        planId = planRef.id;
        await saveAiRun({
          uid: req.user.uid,
          module: 'planner',
          input: parsedBody.data,
          output: { schedule, insights },
        });
      } catch (err) {
        console.warn('[study-plan Firestore skip]', (err as Error).message);
      }
    }

    res.json({ data: { schedule, insights }, planId });
  });

  app.post('/api/ai/generate-quiz', verifyAuth, async (req: AuthedRequest, res: Response) => {
    const parsedBody = GenerateQuizRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid request' });
      return;
    }

    const { apiKey, model } = resolveGeminiConfig();
    if (!apiKey) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    try {
      const prompt = buildGenerateQuizPrompt(parsedBody.data.notes, parsedBody.data.questionCount);
      const output = await generateStructuredJson({
        apiKey,
        model,
        prompt,
        schema: GenerateQuizResponseSchema,
        temperature: 0.25,
      });

      const notesHash = crypto
        .createHash('sha256')
        .update(parsedBody.data.notes)
        .digest('hex')
        .slice(0, 16);

      let quizId: string | null = null;
      if (req.user && !req.user.isDemo && ensureFirebaseAdmin()) {
        try {
          const quizRef = await admin.firestore().collection('quizzes').add({
            uid: req.user.uid,
            notesHash,
            questions: output.questions,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          quizId = quizRef.id;
          await saveAiRun({
            uid: req.user.uid,
            module: 'quiz',
            input: { notesHash, questionCount: parsedBody.data.questionCount },
            output,
          });
        } catch (err) {
          console.warn('[generate-quiz Firestore skip]', (err as Error).message);
        }
      }

      res.json({ data: output, quizId, notesHash });
    } catch (err) {
      console.error('[generate-quiz error]', err);
      res.status(502).json({ error: (err as Error).message || 'Failed to generate quiz.' });
    }
  });

  app.post('/api/ai/job-decode', verifyAuth, async (req: AuthedRequest, res: Response) => {
    const parsedBody = JobDecodeRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid request' });
      return;
    }

    const { apiKey, model } = resolveGeminiConfig();
    if (!apiKey) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    try {
      const prompt = buildJobDecodePrompt(parsedBody.data.description);
      const output = await generateStructuredJson({
        apiKey,
        model,
        prompt,
        schema: JobDecodeResponseSchema,
        temperature: 0.25,
      });

      const runId = req.user && !req.user.isDemo
        ? await saveAiRun({
            uid: req.user.uid,
            module: 'job',
            input: { descriptionPreview: parsedBody.data.description.slice(0, 240) },
            output,
          })
        : null;

      res.json({ data: output, runId });
    } catch (err) {
      console.error('[job-decode error]', err);
      res.status(502).json({ error: (err as Error).message || 'Failed to decode job description.' });
    }
  });

  return app;
}
