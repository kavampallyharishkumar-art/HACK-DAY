# Mumble AI — One Project, Five Challenges

**Mumble AI** is a unified student AI workspace built for **Hack Day 2026**, integrating all five challenge modules inside one React + TypeScript application backed by Firebase and Google Gemini.

## Five Integrated Modules

| # | Module | Route | Core Capabilities |
|---|---|---|---|
| 01 | **Code Explainer** | `/code-explainer` | Line-by-line beginner explanations, possible bug detection, suggested fixes, and concepts |
| 02 | **Smart Study Planner** | `/study-planner` | Deterministic priority timetable (`urgency × difficulty × pendingWeight`) + Gemini study coaching |
| 03 | **Notes to Quiz** | `/notes-to-quiz` | Paste notes or upload `.txt`/`.md`, generate 5 MCQs, interactive quiz & score explanations |
| 04 | **Team Task Tracker** | `/team-tracker` | Real-time Firestore projects, member assignment, task statuses, progress bar & overdue flags |
| 05 | **Job Skill Decoder** | `/job-decoder` | Plain-English role summary, technical/soft skill tags, interactive checklist & learn-first list |

## Google Ecosystem Architecture

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + React Router (deployed on **Firebase Hosting**)
- **Authentication:** **Firebase Authentication** (Google Sign-In, plus a local Demo Sandbox mode for offline testing)
- **Database & Storage:** **Cloud Firestore** (`users`, `aiRuns`, `studyPlans`, `quizzes`, `quizAttempts`, `projects/tasks`) + optional **Firebase Storage** (`.txt` note backups)
- **AI Gateway:** **Firebase Cloud Functions (v2)** / Cloud Run compatible Express server (`/api/ai/code-explain`, `/api/ai/study-plan`, `/api/ai/generate-quiz`, `/api/ai/job-decode`)
- **AI Model & Secrets:** **Google AI Studio (Gemini API)** with server-side **Zod** validation, retry-once JSON repair, and **Google Secret Manager** (`GEMINI_API_KEY` never exposed to the browser)

## Repository Structure

```text
mumble-ai-hub/
├── web/                  # React + TypeScript + Vite SPA
│   └── src/
│       ├── pages/        # Dashboard + 5 challenge modules
│       ├── components/   # Layout, ProgressBar, StatusViews
│       ├── context/      # Firebase Auth + Demo Sandbox context
│       ├── lib/          # Firebase client, API gateway client, deterministic scheduler, storage
│       └── types/        # Shared TypeScript interfaces
├── functions/            # Cloud Functions v2 & Cloud Run Express AI Gateway
│   └── src/
│       ├── index.ts      # Firebase HTTPS function export (`api`)
│       ├── localServer.ts# Standalone Express server (local dev or Cloud Run)
│       ├── aiGateway.ts  # Auth verification, Zod validation, Gemini calls, Firestore persistence
│       ├── prompts.ts    # Structured JSON prompt builders
│       ├── schemas.ts    # Zod request/response schemas
│       └── studyScheduler.ts
├── firebase.json
├── firestore.rules
└── storage.rules
```

## Quick Local Setup

1. **Install dependencies**

   ```bash
   npm run install:all
   ```

2. **Configure environment variables**

   - Copy `functions/.env.example` to `functions/.env` and set `GEMINI_API_KEY=<your-google-ai-studio-key>`.
   - Copy `web/.env.example` to `web/.env` and fill in your `VITE_FIREBASE_*` keys (optional: you can also test immediately using **Enter Demo Sandbox Mode**).

3. **Run the AI Gateway & Web App locally**

   ```bash
   # Terminal 1 — AI Gateway on http://127.0.0.1:8080
   npm run dev:functions

   # Terminal 2 — React SPA on http://localhost:5173 (proxies /api -> :8080)
   npm run dev:web
   ```

4. **Build & Test**

   ```bash
   npm run build
   npm test
   ```

## Deploying to Firebase

```bash
firebase login
firebase use <your-project-id>
firebase functions:secrets:set GEMINI_API_KEY
npm run build
firebase deploy
```

> **Note:** If Firebase Cloud Functions billing is unavailable on your project, deploy `functions/` using the included `functions/Dockerfile` on **Google Cloud Run** and set `VITE_API_BASE_URL` in `web/.env`.
