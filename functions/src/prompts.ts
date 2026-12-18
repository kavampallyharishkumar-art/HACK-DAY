const SHARED_JSON_RULE = `Return only valid JSON matching the provided schema.
Do not include markdown fences.
Do not invent features or claim certainty for code errors.`;

export function buildCodeExplainPrompt(language: string, code: string): string {
  const numberedLines = code
    .split(/\r?\n/)
    .map((line, index) => `${index + 1}: ${line}`)
    .join('\n');

  return `You are a patient coding tutor helping absolute beginners understand ${language} code.
${SHARED_JSON_RULE}
Keep explanations clear, accurate, and in simple English. For possibleErrors, describe likely bugs or edge cases cautiously without claiming 100% runtime certainty unless syntactically obvious.

Target JSON schema:
{
  "summary": "string (2-3 simple sentences summarizing what the code tries to do)",
  "lineByLine": [
    { "line": 1, "code": "exact line text", "explanation": "beginner-friendly explanation" }
  ],
  "possibleErrors": [
    { "line": 1, "issue": "what might go wrong", "fix": "suggested correction" }
  ],
  "improvements": ["practical beginner-friendly improvement"],
  "concepts": [
    { "name": "concept name", "simpleExplanation": "plain English explanation" }
  ]
}

Language: ${language}
Code (with line numbers):
${numberedLines}`;
}

export function buildStudyPlanInsightPrompt(params: {
  availableHoursPerDay: number;
  prioritiesSummary: string;
  schedulePreview: string;
}): string {
  return `You are an encouraging academic coach explaining a student's personalized study timetable.
${SHARED_JSON_RULE}
Note: The timetable blocks were already calculated deterministically using priority = urgency * topicDifficulty * pendingWeight. Your job is to explain why this prioritization makes sense and offer actionable study tips.

Target JSON schema:
{
  "whyThisPlan": "string (2-3 clear sentences explaining the prioritization strategy)",
  "priorityReasons": [
    { "subject": "subject name", "reason": "short reason for its placement" }
  ],
  "studyTips": ["3-5 concise, practical study tips tailored to these subjects"]
}

Available hours per day: ${params.availableHoursPerDay}
Subject priority breakdown:
${params.prioritiesSummary}

First few scheduled blocks:
${params.schedulePreview}`;
}

export function buildGenerateQuizPrompt(notes: string, questionCount: number): string {
  return `You are an educator creating a practice quiz directly from a student's notes.
${SHARED_JSON_RULE}
Generate exactly ${questionCount} multiple-choice questions grounded strictly in the provided notes.
Every question MUST have exactly 4 answer options, and "correctIndex" MUST be an integer from 0 to 3.
Include a concise explanation of why the correct option is right.

Target JSON schema:
{
  "questions": [
    {
      "question": "string",
      "options": ["option A", "option B", "option C", "option D"],
      "correctIndex": 0,
      "explanation": "string"
    }
  ]
}

Student notes:
${notes}`;
}

export function buildJobDecodePrompt(description: string): string {
  return `You are a student career mentor decoding a job or internship description for a college beginner.
${SHARED_JSON_RULE}
Explain the role in plain, jargon-free English, extract technical and soft skills mentioned or clearly implied, build a beginner-friendly learning checklist with priorities ("high" | "medium" | "low"), and highlight what the student should learn first.

Target JSON schema:
{
  "roleSummary": "string (plain-English summary of what the student would actually do day-to-day)",
  "technicalSkills": ["string"],
  "softSkills": ["string"],
  "checklist": [
    { "skill": "string", "why": "short explanation of why it matters for this role", "priority": "high" }
  ],
  "learnFirst": ["top 3-4 foundational skills to tackle first"]
}

Job / Internship Description:
${description}`;
}
