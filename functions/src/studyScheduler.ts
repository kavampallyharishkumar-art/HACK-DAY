import { StudySubjectInputSchema } from './schemas';
import { z } from 'zod';

export type StudySubjectInput = z.infer<typeof StudySubjectInputSchema>;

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

function parseIsoDateUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIsoDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function calculateStudySchedule(params: {
  subjects: StudySubjectInput[];
  availableHoursPerDay: number;
  daysToPlan: number;
  startDate?: string;
}): DeterministicStudySchedule {
  const startIso = params.startDate || new Date().toISOString().slice(0, 10);
  const startDateObj = parseIsoDateUtc(startIso);

  // 1. Flatten topics and compute priority = urgency * topicDifficulty * pendingWeight
  const prioritizedTopics: PrioritizedTopic[] = [];

  for (const subj of params.subjects) {
    const examObj = parseIsoDateUtc(subj.examDate);
    const diffMs = examObj.getTime() - startDateObj.getTime();
    const daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    // Urgency scales smoothly from 10 (exam tomorrow) down toward 1 (far away)
    const urgency = Number((Math.min(10, 14 / daysRemaining)).toFixed(2));

    subj.topics.forEach((topic, idx) => {
      // Slight tie-breaker so earlier listed topics stay in logical order
      const orderBias = 1 + (subj.topics.length - idx) * 0.01;
      const priorityScore = Number(
        (urgency * subj.difficulty * subj.pendingWeight * orderBias).toFixed(2)
      );

      prioritizedTopics.push({
        subject: subj.subject,
        topic,
        examDate: subj.examDate,
        daysRemaining,
        urgency,
        difficulty: subj.difficulty,
        pendingWeight: subj.pendingWeight,
        priorityScore,
      });
    });
  }

  // Sort highest priority first
  prioritizedTopics.sort((a, b) => b.priorityScore - a.priorityScore);

  const days: DeterministicStudySchedule['days'] = [];
  let topicCursor = 0;
  let totalHoursAllocated = 0;

  // Use 0.5h or 1h increments cleanly
  const blockUnit = params.availableHoursPerDay >= 2 ? 1 : 0.5;

  for (let dayIdx = 0; dayIdx < params.daysToPlan; dayIdx++) {
    const currentDate = new Date(startDateObj.getTime() + dayIdx * 86400000);
    const dateIso = formatIsoDateUtc(currentDate);
    const dayLabel = formatDayLabel(currentDate);
    let remainingHours = params.availableHoursPerDay;
    const dayBlocks: StudyBlock[] = [];

    // Filter topics whose exam hasn't passed yet on this date, falling back to all if all passed
    const activeTopics = prioritizedTopics.filter((t) => t.examDate >= dateIso);
    const pool = activeTopics.length > 0 ? activeTopics : prioritizedTopics;

    let guard = 0;
    while (remainingHours >= 0.5 && pool.length > 0 && guard < 24) {
      guard++;
      const chosen = pool[topicCursor % pool.length];
      topicCursor++;

      const allocated = Math.min(
        remainingHours,
        chosen.priorityScore >= 20 && remainingHours >= 1.5 ? 1.5 : blockUnit
      );
      const roundedHours = Math.round(allocated * 2) / 2;
      if (roundedHours < 0.5) break;

      const existingSame = dayBlocks.find(
        (b) => b.subject === chosen.subject && b.topic === chosen.topic
      );
      if (existingSame) {
        existingSame.hours = Number((existingSame.hours + roundedHours).toFixed(1));
      } else {
        dayBlocks.push({
          date: dateIso,
          dayLabel,
          subject: chosen.subject,
          topic: chosen.topic,
          hours: roundedHours,
          priorityScore: chosen.priorityScore,
          examDate: chosen.examDate,
          daysRemaining: chosen.daysRemaining,
        });
      }

      remainingHours = Number((remainingHours - roundedHours).toFixed(1));
      totalHoursAllocated = Number((totalHoursAllocated + roundedHours).toFixed(1));
    }

    // Order blocks within a day by highest priority first
    dayBlocks.sort((a, b) => b.priorityScore - a.priorityScore);

    days.push({
      date: dateIso,
      dayLabel,
      totalHours: Number(dayBlocks.reduce((sum, b) => sum + b.hours, 0).toFixed(1)),
      blocks: dayBlocks,
    });
  }

  return {
    startDate: startIso,
    totalHoursAllocated,
    priorities: prioritizedTopics,
    days,
  };
}
