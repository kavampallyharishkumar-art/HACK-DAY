import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStudySchedule } from '../src/studyScheduler.ts';
import {
  CodeExplainResponseSchema,
  GenerateQuizResponseSchema,
  JobDecodeResponseSchema,
} from '../src/schemas.ts';

test('calculateStudySchedule prioritizes closer exam date and higher difficulty', () => {
  const schedule = calculateStudySchedule({
    startDate: '2026-12-18',
    daysToPlan: 7,
    availableHoursPerDay: 3,
    subjects: [
      {
        subject: 'History',
        topics: ['Industrial Revolution'],
        examDate: '2026-12-30',
        difficulty: 2,
        pendingWeight: 2,
      },
      {
        subject: 'Algorithms',
        topics: ['Dynamic Programming', 'Graphs'],
        examDate: '2026-12-20',
        difficulty: 5,
        pendingWeight: 4,
      },
    ],
  });

  assert.equal(schedule.days.length, 7);
  assert.equal(schedule.totalHoursAllocated, 21);
  assert.equal(schedule.priorities[0].subject, 'Algorithms');
  assert.ok(schedule.priorities[0].priorityScore > schedule.priorities[schedule.priorities.length - 1].priorityScore);
  assert.equal(schedule.days[0].blocks[0].subject, 'Algorithms');
});

test('GenerateQuizResponseSchema enforces 4 options and correctIndex 0..3', () => {
  const valid = GenerateQuizResponseSchema.safeParse({
    questions: [
      {
        question: 'What does HTTP 401 indicate?',
        options: ['OK', 'Unauthorized', 'Not Found', 'Server Error'],
        correctIndex: 1,
        explanation: '401 means authentication is required or invalid.',
      },
    ],
  });
  assert.equal(valid.success, true);

  const invalid = GenerateQuizResponseSchema.safeParse({
    questions: [
      {
        question: 'Bad quiz',
        options: ['A', 'B'],
        correctIndex: 3,
        explanation: 'Missing options',
      },
    ],
  });
  assert.equal(invalid.success, false);
});

test('CodeExplainResponseSchema and JobDecodeResponseSchema validate normalized payloads', () => {
  const codeCheck = CodeExplainResponseSchema.safeParse({
    summary: 'Loops through numbers and prints each.',
    lineByLine: [{ line: 1, code: 'for x in nums:', explanation: 'Iterates over nums.' }],
    possibleErrors: [],
    improvements: ['Use descriptive variable names.'],
    concepts: [{ name: 'Iteration', simpleExplanation: 'Repeating steps for each item.' }],
  });
  assert.equal(codeCheck.success, true);

  const jobCheck = JobDecodeResponseSchema.safeParse({
    roleSummary: 'Entry-level frontend intern.',
    technicalSkills: ['React', 'TypeScript'],
    softSkills: ['Communication'],
    checklist: [{ skill: 'React', why: 'Core UI library', priority: 'high' }],
    learnFirst: ['JavaScript', 'React'],
  });
  assert.equal(jobCheck.success, true);
});
