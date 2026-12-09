# The Agent Trio – AI Event Planner

![Node.js 22.13+](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?logo=node.js&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

The Agent Trio is an AI-powered event-planning application. A React workspace sends an event brief to three server-side Gemini roles: **Mastermind** structures the work, **Workhorse** drafts the schedule, budget and checklist, and **Devil's Advocate** reviews the plan and can request corrections. Plans and checklist progress use local SQLite during development and Neon Postgres when `DATABASE_URL` is configured.

The original six-scene Glyph Fan animated landing page remains at `/`; the separate planning workspace is at `/planner`.

## Table of Contents

- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Main Features](#main-features)
- [The Three AI Agents](#the-three-ai-agents)
- [AI Agent Workflow](#ai-agent-workflow)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Google Gemini API Integration](#google-gemini-api-integration)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Database Structure](#database-structure)
- [Key Prompts Used](#key-prompts-used)
- [Error Handling and Validation](#error-handling-and-validation)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Deployment](#deployment)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author and Hackathon](#author-and-hackathon)
- [License and Attribution](#license-and-attribution)

## Problem Statement

Organising a college fest, workshop, birthday party or other event involves coordinating dates, guests, schedules, budgets and many small tasks. Planning manually can lead to overspending, clashing activities and forgotten preparation. A single AI-generated draft may also miss problems in its own work.

The Agent Trio addresses this by splitting planning and review across three specialised AI agents. The backend also performs independent checks for important numerical and schedule constraints before saving a plan.

## Project Objectives

- Turn event details into an actionable planning structure.
- Generate an event-day schedule and itemised budget.
- Produce a prioritised preparation checklist.
- Review guest needs, timing, budget estimates, missing work and risks.
- Improve the plan through a bounded review and correction loop.
- Save plans and checklist progress for later use.

## Main Features

- Event form for an optional name, event type, date, budget, currency and guest count.
- Eight event types: College Fest, Birthday Party, Wedding, Workshop, Conference, Corporate Event, Cultural Event and Other.
- Gemini-backed, structured output from three distinct agent roles.
- Live agent status updates over Server-Sent Events (SSE) while generation runs.
- Schedule, category budget, itemised expenses, checklist, risks and assumptions in the generated result.
- Deterministic server-side budget reconciliation to the selected currency precision, plus independent schedule-overlap and guest-management checks.
- Devil's Advocate review, up to two Workhorse correction rounds, and visible approved, warnings or unresolved status.
- Persistent plan listing/opening/revision/deletion and saved checklist completion state.
- Original animated landing page, event-themed local card artwork, and a separate responsive planner workspace.

Plans are planning recommendations. The application does not reserve venues, book vendors or make purchases. It has no user sign-in or account-based data separation; saved plans belong to the local application database.

## The Three AI Agents

### 1. Mastermind — Planning Agent

Mastermind receives the validated event details and any revision context. It returns an analysis, at least four planning steps, a task breakdown with owners, priorities and dependency titles, and assumptions. The backend validates this response against a strict schema before passing it on.

### 2. Workhorse — Execution Agent

Workhorse receives the event and Mastermind's task plan. It creates the event schedule, budget categories with expense estimates, preparation checklist, risks and assumptions. During a correction round, it also receives the previous draft and Devil's Advocate's blocking findings.

### 3. Devil's Advocate — Review Agent

Devil's Advocate receives Workhorse's draft together with independent server findings. It reviews budget practicality, schedule timing, guest requirements, missing activities, risks and assumptions, then returns findings and a review decision. The server preserves warnings and blocking issues in the result rather than presenting an unresolved plan as approved.

## AI Agent Workflow

```mermaid
flowchart TD
    U[User submits event details] --> V[Backend validates event]
    V --> M[Mastermind: analysis, steps and task breakdown]
    M --> W[Workhorse: schedule, budget and checklist]
    W --> I[Independent server checks: budget, timing, guests and due dates]
    I --> D[Devil's Advocate: plan review]
    D --> Q{Blocking issue or revise decision?}
    Q -- No; approved or warning-only --> F[Save and return reviewed plan]
    Q -- Yes; fewer than 2 correction rounds --> C[Send findings to Workhorse]
    C --> W
    Q -- Yes; correction limit reached --> R[Save and return with unresolved status]
```

The backend allows a maximum of **two correction rounds** after the initial Workhorse draft. When the limit is reached, remaining blocking issues are shown as unresolved and the plan is not marked approved. All three roles make separate Gemini requests using the selected model.

## Technology Stack

| Area | Technologies verified in the project |
|---|---|
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 4 via `@tailwindcss/vite` |
| Backend | Node.js (22.13+), TypeScript, Express 5 |
| AI | Google Gemini API through the official `@google/genai` SDK |
| Validation | Zod 4 |
| Database | Local SQLite through Node's built-in `node:sqlite`; Neon Postgres through `pg` when `DATABASE_URL` is set (required on Vercel) |
| Runtime configuration | `dotenv` |
| API protections | Helmet and `express-rate-limit` |
| Tests | Vitest 3 |

## Project Architecture

In development, the browser loads the Vite app on port `5175`; Vite forwards `/api` calls to Express on port `3003`. The client uses JSON endpoints for saved-plan operations and requests SSE for generation/revision status. In production, the Express server can serve the built frontend and API from the same origin. The backend validates input, orchestrates Gemini requests, applies independent checks, and persists finished plan records to SQLite locally or Postgres when `DATABASE_URL` is configured.

```mermaid
flowchart LR
    Browser[Browser: React planner and animated landing page]
    Vite[Vite development server :5175]
    API[Express API :3003]
    Workflow[Agent orchestrator and Zod validation]
    Gemini[Google Gemini API]
    Store[(SQLite locally / Postgres on Vercel)]

    Browser -->|Page and /api requests| Vite
    Vite -->|/api proxy in development| API
    API --> Workflow
    Workflow -->|three structured generation roles| Gemini
    Workflow -->|save/read plans and checklist state| Store
    API -->|JSON or SSE events| Browser
```

### Repository layout

```text
.
├── public/assets/events/       # Eight local event card artworks and decorative SVGs
├── server/
│   ├── db/                     # SQLite and Postgres repositories, migrations and plan queries
│   ├── routes/                 # Plan API routes
│   ├── app.ts                  # Express middleware, health route and API mounting
│   ├── env.ts                  # Loads server/.env
│   ├── errors.ts               # HTTP error type
│   ├── orchestrator.ts         # Three-agent workflow and independent checks
│   ├── provider.ts             # Gemini discovery, selection and requests
│   ├── schemas.ts              # Input and structured AI output schemas
│   ├── types.ts                # Plan and workflow types
│   ├── index.ts                # Local server and Vercel Express entry
│   ├── package.json            # Isolated backend deploy dependencies
│   ├── package-lock.json
│   └── vercel.json             # Backend Function duration
├── src/
│   ├── components/ui/          # Preserved Glyph Fan animated landing page
│   ├── planner/                # Planner page, API client and dashboard components
│   ├── App.tsx                 # Routes `/` and `/planner` by pathname
│   ├── index.css               # Global and landing page styles
│   └── main.tsx                # React entry point
├── tests/                      # Database and agent/provider tests
├── .env.example                # Safe environment template
├── index.html
├── package.json                # Shared frontend/backend scripts and dependencies
├── package-lock.json
├── PROMPT.md                  # Prompt record, summaries and runtime instructions
├── vite.config.ts
├── vercel.json                # Frontend SPA fallback
└── LICENSE
```

The SQLite file under `data/`, build outputs (`dist/`, `server-dist/`), `node_modules/`, and `server/.env` are runtime/local files and are not source-tree entries.

## Google Gemini API Integration

The server imports `GoogleGenAI` from `@google/genai`. It reads `GEMINI_API_KEY` from `server/.env` through `server/env.ts`; the Vite frontend never receives the key. Mastermind, Workhorse and Devil's Advocate each call Gemini separately through the same backend provider adapter.

When `GEMINI_MODEL=auto` (also the default if the variable is unset), the provider:

1. Lists models available to the configured API key.
2. Keeps Gemini models whose advertised actions include `generateContent`, and excludes specialised, preview or deprecated model names/metadata.
3. Ranks compatible models using their family/version and available descriptive metadata.
4. Probes candidates with a structured JSON generation request and selects the first one that returns the required JSON.
5. Caches the selected client/model for 15 minutes (concurrent discovery is coalesced).

If a specific `GEMINI_MODEL` is configured, the server checks that exact model and probes it. It does not silently switch to another model if the configured one is unavailable or incompatible. Agent calls request `application/json` responses with a JSON schema; Zod validates the parsed response before the workflow uses it. Provider errors are mapped to safe messages for missing/invalid credentials, quota and rate limits, unavailable models, malformed JSON and network failures.

No AI-generated fallback plan is used when Gemini is unavailable. The `/api/health` endpoint exposes only whether a key is configured; it does not test model discovery or prove that a Gemini request will succeed.

## Installation and Setup

### Prerequisites

- Node.js **22.13 or newer** (the backend uses Node's built-in `node:sqlite`).
- npm.
- A Gemini API key from Google AI Studio for plan generation.

### Run locally

Clone the repository after replacing the placeholder with the submitted repository URL:

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
npm install
```

There is one root `package.json`; install dependencies once from the project root. Create the backend environment file from the safe template:

```bash
# macOS / Linux
cp .env.example server/.env

# Windows PowerShell
Copy-Item .env.example server/.env
```

Edit `server/.env` and enter your own `GEMINI_API_KEY`. Keep that file private. `GEMINI_MODEL=auto` discovers a compatible model automatically. Local development uses SQLite by default and applies migrations on startup. To use Neon locally, set `DATABASE_URL` to its pooled connection string; the backend applies Postgres migrations when it starts handling requests.

Start both the backend and frontend together:

```bash
npm run dev
```

Open the animated landing page at [http://localhost:5175](http://localhost:5175), then choose **Start Planning** or open [http://localhost:5175/planner](http://localhost:5175/planner). The API listens on port `3003` by default and Vite proxies `/api` requests to it. Both development ports are strict; if occupied, stop the conflicting process or change the corresponding configuration.

Without a valid API key and a compatible Gemini model, the API can start and saved-plan routes can work, but generation returns a clear configuration/provider error and does not save a fake plan.

## Environment Variables

Copy `.env.example` to `server/.env`. The checked-in template has an empty key placeholder; it contains no credential.

| Variable | Purpose | Required |
|---|---|---|
| `GEMINI_API_KEY` | Server-side authentication to Google Gemini. Required to generate or revise plans; the backend itself can start without it. | For AI planning |
| `GEMINI_MODEL` | `auto` discovers and verifies a model; a specific listed Gemini model ID can be pinned. Defaults to `auto` when omitted. | No |
| `DATABASE_URL` | Server-only PostgreSQL connection string. Required on Vercel; optional locally to use Neon instead of SQLite. Use Neon’s pooled connection string for the backend. | Vercel / optional locally |
| `VITE_API_URL` | Public base URL of the separately deployed backend, with no trailing `/api`. Vite substitutes this value into the frontend at build time. Leave unset for local development, where relative `/api` requests go through the Vite proxy. | For split Vercel deployment |
| `PORT` | Express server port. Defaults to `3003`. | No |
| `DATABASE_PATH` | Local SQLite file path, used only when `DATABASE_URL` is unset. Defaults to `data/planner.sqlite`. | No |
| `CORS_ORIGIN` | Comma-separated exact browser origins allowed by the API. Defaults to the two local Vite origins. | No |

Example values (replace the key placeholder locally; never commit the real value):

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=auto
PORT=3003
DATABASE_URL=
DATABASE_PATH=./data/planner.sqlite
CORS_ORIGIN=http://localhost:5175,http://127.0.0.1:5175
```

`DATABASE_URL` is a secret and must only be set for the backend. On Vercel, configure it with Neon’s pooled Postgres connection string; the backend creates its schema automatically. Local development continues to use SQLite when `DATABASE_URL` is blank or unset. Existing local SQLite plans are not copied to Neon automatically. `VITE_API_URL` is a frontend build variable and should be set in the frontend Vercel project's environment settings (or in a root `.env.local` for a local split-origin setup); it is not a secret. The server loads backend settings from `server/.env`. `.env.example` is safe to commit; `.env` and `.env.*` are ignored except for `.env.example`.

## API Documentation

All routes are served by the Express backend. In local development, the frontend reaches them through Vite's `/api` proxy. JSON errors use `{ "error": { "code": "...", "message": "...", "details": [] } }` when field details are applicable.

| Method | Endpoint | Purpose | Request body | Success |
|---|---|---|---|---|
| `GET` | `/api/health` | Reports API, database and credential configuration status; does not call Gemini. | — | `200` with `{ ok, aiConfigured, database }` |
| `POST` | `/api/plans/generate` | Validates event input, runs the agents, then saves the completed workflow result. | Event object below | `201` with `{ plan: PlanRecord }` |
| `GET` | `/api/plans` | Lists saved-plan summaries, newest updated first. | — | `200` with `{ plans: PlanSummary[] }` |
| `GET` | `/api/plans/:id` | Loads a saved plan and its agent/review results. | — | `200` with `{ plan: PlanRecord }` |
| `POST` | `/api/plans/:id/revise` | Re-runs the agents for the saved event and updates the record only after completion. | `{ "revisionNote": "..." }` (optional; max 2,000 characters) | `200` with `{ plan: PlanRecord }` |
| `PATCH` | `/api/plans/:id/checklist/:itemId` | Persists one checklist item's completion state. | `{ "completed": true }` | `200` with `{ plan: PlanRecord }` |
| `DELETE` | `/api/plans/:id` | Deletes a saved plan. | — | `204` with no body |

### Generate request

All fields except `name` are required. `eventDate` must be a valid current or future `YYYY-MM-DD` date; `totalBudget` must be positive and representable at the selected currency's precision.

```http
POST /api/plans/generate
Content-Type: application/json

{
  "name": "Community Design Workshop",
  "eventType": "Workshop",
  "eventDate": "2027-06-15",
  "totalBudget": 100000,
  "currency": "INR",
  "guests": 50
}
```

The response envelope is `{ "plan": { "id", "event", "plan", "agentActivity", "createdAt", "updatedAt" } }`. The nested plan contains the schedule, budget categories and expenses, checklist, risks, assumptions, totals and review results. Review status is `approved`, `warnings` or `unresolved`.

### Live agent updates

For generation and revision, the browser sends `Accept: text/event-stream`. The same endpoint then streams `status` events for the actual workflow, followed by `result` or `error`. Without that header the endpoint returns JSON after the workflow finishes.

```text
event: status
data: {"type":"status","agent":"mastermind","status":"running","message":"..."}

event: result
data: {"type":"result","record":{"id":"...","event":{},"plan":{},"agentActivity":{}}}
```

Other relevant responses include `400` for invalid JSON or input, `404` for missing plans/checklist items, and `429` when generation/revision is rate-limited. Gemini failures are returned as errors and are not saved as successful plans.

## Database Structure

Local development uses Node's built-in `node:sqlite` API, with `data/planner.sqlite` as the default file. When `DATABASE_URL` is set, the backend uses PostgreSQL through `pg`. Postgres migrations are applied automatically under a transaction lock when the backend first handles a request.

| Table | Purpose and stored fields |
|---|---|
| `schema_migrations` | Applied migration `version`, `name` and `applied_at` timestamp. |
| `plans` | `id` primary key; serialized `event_json`, `plan_json`, `agent_activity_json`; constrained review `status`; `created_at` and `updated_at`. An index orders plans by `updated_at`. |

The application keeps event, generated plan and agent details as JSON in the `plans` row (`JSONB` on Postgres). Checklist completion is part of the saved plan JSON and updates the plan's `updated_at` timestamp. Plan creation/revision are atomic writes; checklist updates use a transaction and lock the affected Postgres row. Failed AI workflows are not inserted or marked as successful.

## Key Prompts Used

The development items below summarize the project instructions supplied during implementation; they are **not claimed to be exact historical transcripts**. Separate, verbatim runtime instruction excerpts are identified as such and come from [`server/orchestrator.ts`](server/orchestrator.ts). The detailed prompt record is available in [**View Complete Prompts**](PROMPT.md).

### 1. Original reference design preservation and frontend development

- **Purpose:** Adapt the supplied animated React website to the event-planning project while retaining its recognizable design.
- **Important instructions:** Inspect the existing page first; preserve its six animated scenes, typography, colors, sizing, card positions, scrolling behavior, timing and motion calculations. Replace portfolio-related copy and artwork with event-planning content, and connect the existing call to action to the planner.
- **Intended output:** An event-planning landing page using the existing animation, plus a separate `/planner` workspace. The animation implementation remains in `src/components/ui/glyph-fan-motion-template.tsx`.

### 2. AI Event Planner problem statement implementation

- **Purpose:** Turn the supplied event-planning problem into a usable application rather than a static concept page.
- **Important instructions:** Accept event type, date, budget and guest count (with an optional name); create a schedule, budget allocation and checklist; make the three roles collaborate; replace unrelated portfolio content and fake testimonials with truthful project copy and planning checks.
- **Intended output:** The `/planner` workflow and a reviewed event plan that includes schedule, budget, checklist, risks, assumptions and review results.

### 3. Frontend and backend development

- **Purpose:** Connect the existing React project to a persistent server-side planning workflow.
- **Important instructions:** Keep React, TypeScript and Vite; add a responsive planner interface and working API; use Node.js, Express, TypeScript, SQLite and request validation; implement plan generation, saved-plan management and checklist updates; keep backend responsibilities separate from the UI.
- **Intended output:** Reusable planner components, Express API routes, SQLite migrations/persistence, and root-level development, type-check, test and production-build commands.

### 4. Google Gemini API integration

- **Purpose:** Power each planning role with genuine server-side AI requests.
- **Important instructions:** Use Google's official `@google/genai` SDK; load `GEMINI_API_KEY` only on the backend; request structured JSON; validate each result; provide clear configuration, authentication, quota, network and invalid-response errors; never substitute fabricated plans or expose the credential to the browser.
- **Intended output:** A shared backend Gemini provider used by Mastermind, Workhorse and Devil's Advocate, with safe error handling and no AI-generated fallback when a request fails.

### 5. Automatic Gemini model discovery and selection

- **Purpose:** Avoid requiring the user to research or enter a model name when automatic selection is requested.
- **Important instructions:** With `GEMINI_MODEL=auto`, list models available to the configured key; filter for compatible text generation; test structured JSON generation; cache a working selection; use it for all three roles. If a specific ID is configured, validate that model and don't silently substitute another one.
- **Intended output:** Model discovery and verification in `server/provider.ts`, with a 15-minute selection cache and clear errors when no compatible model is available.

### 6. Mastermind agent implementation

- **Purpose:** Convert the event brief into an assigned and prioritised planning structure for the next agent.
- **Important instructions:** The runtime role is told to break the event into smaller tasks, consider event type/date/budget/guest count, assign priorities and owners, include task dependencies and assumptions, treat user strings as data, and return schema-shaped JSON.
- **Intended output:** An analysis, at least four planning steps and at least six task-breakdown entries, validated by the backend before Workhorse receives them.
- **Verbatim runtime excerpt:** “Break the user's event into practical planning steps and smaller tasks.”

### 7. Workhorse agent implementation

- **Purpose:** Turn Mastermind's structure into a complete practical plan.
- **Important instructions:** Generate a chronological non-overlapping schedule, budget categories with itemised expenses, an actionable dated checklist, risks and assumptions; use the event date and guest count; avoid claiming bookings; return only structured JSON.
- **Intended output:** At least four schedule items, four budget categories and eight checklist items. The server reconciles budget amounts to the user's exact budget and assigns checklist IDs.
- **Verbatim runtime excerpt:** “Use the Mastermind task plan to create the complete practical plan.”

### 8. Devil's Advocate agent implementation

- **Purpose:** Critique Workhorse's draft and surface concrete issues before the plan is presented.
- **Important instructions:** Review budget arithmetic and estimate practicality, schedule order/overlaps, guest needs, missing activities, preparation, risks and assumptions; return a decision, findings and checks in the expected JSON shape.
- **Intended output:** Review findings and a decision that the orchestrator combines with independent backend checks to determine whether the plan needs another correction.
- **Verbatim runtime excerpt:** “Review the proposed plan, not your own output.”

### 9. Agent collaboration and correction loop

- **Purpose:** Make the roles pass real outputs and review feedback through the backend instead of acting as decorative UI cards.
- **Important instructions:** Send Mastermind's tasks to Workhorse, send Workhorse's plan to Devil's Advocate, return blocking findings to Workhorse, and limit correction attempts. Preserve unresolved issues and never report a blocked plan as approved.
- **Intended output:** A sequential backend workflow with actual agent requests and status updates, up to two correction rounds, and final `approved`, `warnings` or `unresolved` review status.

### 10. Testing, debugging and final project verification

- **Purpose:** Check that implementation claims match the application and catch regressions before documenting the project.
- **Important instructions:** Verify form validation, API wiring, all three roles, correction behavior, independent budget checks, persistence, checklist updates, error handling, TypeScript and production build. Distinguish mocked tests from live provider checks; don't claim unverified results.
- **Intended output:** Vitest coverage for backend validation/orchestration/provider logic and SQLite persistence, plus working type-check and build scripts. The current automated tests mock provider responses and do not call Gemini live.

### Prompt engineering approach

The work was approached iteratively: first constrain the design changes, then translate the problem statement into a separate planner workspace, then build the frontend/backend connection and persistence, configure Gemini/model discovery, and define focused instructions for the three roles. The review loop and independent checks were added to make generated plans easier to inspect, followed by tests and documentation. Structured prompts, explicit JSON schemas and separate responsibilities make outputs more consistent and reviewable; they do not guarantee that all real-world estimates are correct.

The development descriptions above are summaries of the supplied task instructions, not reconstructed text presented as original verbatim prompts. The three short runtime excerpts are exact excerpts from the implemented agent prompts. [**View Complete Prompts**](PROMPT.md) contains the detailed prompt notes and the implemented runtime instructions.

## Error Handling and Validation

- **Event input:** The UI checks required fields and date/number formatting. The backend independently validates a strict event schema: supported event type, valid non-past date, positive bounded budget, supported 3-letter currency, currency precision, guest count from 1 to 100,000, and optional name up to 100 characters.
- **Gemini output:** Each role's JSON is parsed and validated against a strict Zod schema. Empty or invalid JSON, unavailable/incompatible models, authentication failures, quota/rate limits, timeouts and network errors become clear API errors. No normal-runtime mock response or fallback plan is used.
- **Budget:** The backend converts amounts to the currency's minor units and uses deterministic largest-remainder distribution to reconcile categories and itemised expenses exactly to the entered amount. It reports the resulting total and remaining amount.
- **Schedule and guest needs:** The backend independently checks positive schedule ranges, overlaps, and the presence of an explicit guest-management reference. The Advocate also reviews the plan and practical estimates. The guest-management check is a content heuristic, not a complete attendance-capacity calculation.
- **Checklist dates:** The workflow flags due dates before the current server date or after the event date as blocking findings.
- **Review limit:** At most two corrections are requested. A plan with blocking findings after that limit is saved with `unresolved` status and `approved: false`.
- **HTTP errors:** Validation, missing-resource, rate-limit and Gemini errors use structured responses. A missing key produces: `Gemini API is not configured. Please add your GEMINI_API_KEY to the backend .env file.`

Devil's Advocate is an AI reviewer; the budget reconciliation and schedule/guest checks run in backend code independently. These checks reduce common mistakes but are not a substitute for confirming vendors, venue capacity, prices or event-specific requirements.

## Testing

Tests use **Vitest** and mock Gemini responses in tests only. They do not call the live Gemini API.

| Test area | Coverage present |
|---|---|
| Event validation | Invalid dates, budget, currency, guest count and missing event type. |
| Orchestration | Three separate roles, a successful correction round and unresolved status after the two-round limit. |
| Budget and schedule | Currency-precision allocation and overlap detection. |
| Gemini provider logic | Missing-key error, compatible-model filtering/ranking, structured response probe and no fallback from a pinned unavailable model. |
| SQLite | Saving, reopening the database and retaining checklist progress. |

Commands from the root:

```bash
npm test
npm run typecheck
npm run build
```

Verification performed for the Vercel preparation on **2026-12-09**: `npm test` passed (2 test files, 11 tests); `npm run build` passed, including frontend/backend TypeScript checks, server compilation and Vite production build. A local Express smoke check passed for health, plan listing, invalid-generation validation, missing-plan get/revise/checklist/delete responses, and a configured CORS preflight. It did not send a valid generation request to Gemini or test a deployed Vercel URL. The automated suite mocks provider responses; live generation still requires a valid key, model access and quota.

## Screenshots

No application screenshot files are currently present in the repository. Add real captures under `screenshots/` and update this section when available. Suggested files:

- `screenshots/landing-desktop.png` — original animated landing page.
- `screenshots/planner-form.png` — event input workspace.
- `screenshots/reviewed-plan.png` — generated plan dashboard with review status.

These are filenames to add later, not existing screenshots.

## Deployment

The repository uses a single root Vite app (`src/`, `public/`) and a backend in `server/`; there are no `frontend/` or `backend/` directories in this checkout. Two Vercel projects can use the same Git repository with different Root Directory settings.

### Frontend Vercel project

| Setting | Value |
|---|---|
| Root Directory | `.` (repository root) |
| Framework Preset | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variable | `VITE_API_URL=https://<backend-project>.vercel.app` |

The root [`vercel.json`](vercel.json) rewrites SPA routes to `index.html` so refreshing `/planner` works. Set `VITE_API_URL` to the backend origin only; the frontend adds `/api/...` to it. This value is public and is embedded at build time, so redeploy the frontend after changing it.

### Backend Vercel project

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Framework Preset | Express |
| Install Command | `npm ci` (uses `server/package-lock.json`) |
| Build Command | Leave the default / no separate build command |
| Output Directory | Not applicable for an Express function |
| Environment Variables | `DATABASE_URL` (pooled Neon Postgres URL), `GEMINI_API_KEY`, optional `GEMINI_MODEL=auto`, and `CORS_ORIGIN=https://<frontend-project>.vercel.app` |

`server/index.ts` exports the Express app as the default export for Vercel. It starts a standalone HTTP listener only for local scripts. [`server/vercel.json`](server/vercel.json) allows up to 300 seconds for the multi-agent request; the available maximum depends on the Vercel plan and Function settings. The backend's existing routes remain under `/api`.

Vercel requires `DATABASE_URL`; without it, the backend stops with a clear configuration error instead of falling back to temporary SQLite storage. Set it to Neon’s pooled Postgres connection string. The backend applies the `schema_migrations` and `plans` schema automatically, and its pool uses Vercel's lifecycle helper to release idle connections before a function instance suspends. Local SQLite remains the default when `DATABASE_URL` is unset. Existing SQLite records are not automatically imported into Neon.

### Deployment steps

1. Push this project to the Git repository you want to connect.
2. Create a Neon database from the Vercel Marketplace and copy its pooled connection string. In Vercel, import the repository to create a **backend** project. Set Root Directory to `server`, Framework Preset to Express, Install Command to `npm ci`, and add `DATABASE_URL`, `GEMINI_API_KEY` as a secret, optional `GEMINI_MODEL=auto`, and the production frontend origin as `CORS_ORIGIN`.
3. Deploy the backend and copy its production origin, such as `https://<backend-project>.vercel.app`.
4. Import the same repository again as a separate **frontend** project. Set Root Directory to `.`, Framework Preset to Vite, Install Command to `npm ci`, Build Command to `npm run build`, and Output Directory to `dist`.
5. Add `VITE_API_URL` to the frontend project's Production environment using the backend origin from step 3, then deploy the frontend.
6. Set the backend `CORS_ORIGIN` to the exact deployed frontend origin (no trailing slash) and redeploy the backend. Add exact Preview origins separately if you use preview deployments.
7. Confirm `/api/health` responds on the backend URL, then test plan generation, plan listing/opening, revision, checklist update and deletion from the frontend. These workflows depend on a compatible Gemini key/model and the configured Neon database.

Vercel documentation: [Express](https://vercel.com/docs/frameworks/backend/express), [monorepo Root Directories](https://vercel.com/docs/monorepos), [Vercel Function filesystem](https://vercel.com/docs/functions/runtimes), and [`vercel.json` rewrites](https://vercel.com/docs/project-configuration/vercel-json).

For non-Vercel production builds, the existing single Node service can still be run with:

```bash
npm ci
npm run build
npm start
```

`npm start` launches the compiled Express server, which serves the frontend from `dist/` and the API from the same origin. Set `GEMINI_API_KEY`, optional `GEMINI_MODEL`, `PORT`, and (if using a separate browser origin) `CORS_ORIGIN` in the hosting environment. Set `DATABASE_URL` to use Neon/Postgres; otherwise, the server uses SQLite at `DATABASE_PATH` and the host must provide persistent writable storage. The host must run Node.js 22.13 or newer.

- **Live application URL:** Not deployed / add URL when available.
- **Frontend Vercel URL:** Add after deployment.
- **Backend Vercel URL:** Add after deployment.
- **GitHub repository URL:** Add the submitted repository URL.

## Security

- Gemini credentials are loaded by the backend and must never be placed in React code, browser storage, screenshots, examples or public logs.
- The checked-in `.env.example` contains an empty key placeholder. `.gitignore` excludes `.env`, `.env.*` (while allowing `.env.example`), `data/` and SQLite files.
- The Express app uses Helmet security headers, an exact-origin allowlist from `CORS_ORIGIN`, a 32 KB JSON body limit, and a limit of 10 generation/revision requests per 15 minutes per client IP.
- Request schemas reject unknown fields and constrain event input and agent output. Error responses do not return the API key.
- No user authentication or per-user plan access control is implemented. Do not expose a shared instance with private event data until access control and deployment-specific protections are added.

This workspace does not include Git metadata, so whether a local `.env` file is already present in a Git index could not be confirmed. The ignore rule is present; before publishing from a Git checkout, verify that no secret file is tracked (for example, with `git ls-files`).

## Future Improvements

These are ideas, not features currently implemented:

- Add accounts and per-user plan access controls.
- Add export/print views and calendar integration.
- Add configurable venue/region inputs and richer guest-capacity checks.
- Add production monitoring, deployment automation and live Gemini integration tests using a secure test credential.
- Add in-repository screenshots and a CI build badge after a CI workflow exists.

## Author and Hackathon

- **Project:** The Agent Trio – AI Event Planner
- **Competition:** PromptWars × Syntax Squad
- **Category:** AI-powered application / AI Event Planner
- **Author:** `[Add author name]`
- **GitHub / social links:** `[Add links]`

## License and Attribution

The project retains its MIT license. The Glyph Fan Motion landing template attribution is preserved in [`LICENSE`](LICENSE): created by Kedhareswer Naidu, [kedhar.pages.dev](https://kedhar.pages.dev).
