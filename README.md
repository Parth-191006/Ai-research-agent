# Vellum — Autonomous AI Research Agent

Vellum is a research workspace where an autonomous agent plans, searches, reads, verifies and writes a fully cited research report on any topic you give it. The research is done against live web sources (Tavily or Exa for search, Firecrawl for reading pages, PDF parsing for documents) and by a configurable OpenAI-compatible LLM. Nothing is mocked: every step in the live view comes from a real backend event, and every reference in a report points to a source the agent actually discovered and read.

```
Landing page  →  Register / Sign in  →  Dashboard  →  Configure research  →  Live research  →  Report viewer / exports
```

## Features

- **Real multi-stage research engine** — planning, web search, page reading, extraction, claim verification, gap follow-up research (with LLM tool calling), analysis and report writing, driven by one orchestrator with per-depth budgets.
- **Live research view** — Server-Sent Events (SSE) stream real stage changes, activity log entries, discovered/read source counts and errors while the agent works. Progress is derived from persisted events only.
- **Cited reports** — structured 11-section report (Executive Summary … Research Limitations … References). Citations are validated, renumbered in order of first use, and linked to a reference panel with expandable source details. Invalid citations and any model-written reference list are removed.
- **Report viewer** — table of contents, clickable citations, source reference panel with per-source claims, search inside the report, copy, save, print, export to Markdown (JSON through the API) and "Save as PDF" through the browser print dialog.
- **Research history** — every project stores its question, configuration, plan, queries, sources, findings, verification, analysis, report and activity log. Rename, delete, save/unsave and search projects.
- **Authentication** — JWT access tokens, bcrypt password hashing, protected routes, per-user ownership checks on every research endpoint, optional ADMIN role.
- **Hardening** — Zod input validation, rate limits, CORS allow-list, Helmet headers, SSRF-safe fetching (DNS + per-hop URL checks, manual redirects), prompt-injection isolation of external content, and hard limits on LLM calls, queries, sources and follow-up rounds.
- **Print-journal UI** — React + TypeScript + Vite + Tailwind CSS + Lucide icons. Cream paper, Fraunces headlines and vermilion ink accents. Responsive landing page, auth pages, dashboard, configuration form, live run view and report viewer.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 3, Lucide React, react-markdown + remark-gfm |
| Backend | Node.js (≥ 20), Express 4, TypeScript, Zod, Helmet, express-rate-limit, jsonwebtoken, bcryptjs |
| Database | PostgreSQL + Prisma ORM (schema + SQL migration included) |
| AI | OpenAI or any OpenAI-compatible chat completions API (`LLM_BASE_URL`, `LLM_MODEL`) with JSON outputs and tool calling |
| Research tools | Tavily or Exa (web search), Firecrawl (scraping), built-in safe fetcher fallback, `pdf-parse` (PDF text extraction) |

## Repository layout

```
.
├── client/                       # React + Vite frontend (deploy root for Vercel)
│   ├── src/
│   │   ├── components/           # UI primitives, report viewer, research panels, dashboard cards
│   │   ├── pages/                # Landing, Login, Register, Dashboard, NewResearch, Project (live), Report
│   │   ├── layouts/              # App shell with sidebar + profile menu
│   │   ├── hooks/                # Auth context, SSE research stream, debounce, document title
│   │   ├── services/             # Fetch client + research API helpers
│   │   ├── types/ utils/         # Shared types, citation parsing, formatting, constants
│   │   ├── App.tsx  index.css  main.tsx
│   ├── vercel.json               # SPA rewrites + build settings
│   └── vite.config.ts            # Dev server on 127.0.0.1:5173, /api proxy → 127.0.0.1:4000
├── server/                       # Express + Prisma backend (deploy root for Render)
│   ├── prisma/
│   │   ├── schema.prisma         # Users, ResearchProjects, Plans, Queries, Sources, Findings, Reports, Activities, SavedReports
│   │   └── migrations/20261223000000_init/migration.sql
│   ├── src/
│   │   ├── agents/               # planner, extractor, verifier, gapHunter, analyst, reportWriter, orchestrator
│   │   ├── services/             # llm, search, scraper, report, research, auth, events (SSE bus)
│   │   ├── controllers/ routes/ middleware/ utils/ config/ types/
│   │   ├── app.ts                # Express app factory
│   │   └── index.ts              # Boot: DB check, recovery of stale runs, listen, graceful shutdown
│   └── railway.json              # Legacy Railway build/start/healthcheck config (not used on Render)
├── .env.example                  # Every environment variable, documented
└── package.json                  # npm workspaces + root scripts
```

## How the agent works

`server/src/agents/orchestrator.ts` runs each research project through 11 persisted stages. Each stage is a separate module that calls the LLM with its own instructions and a strict output schema; the orchestrator validates every response, tracks token usage and LLM calls, retries or repairs malformed JSON, records failures, and enforces the depth budget.

| # | Stage | What happens | Module |
| --- | --- | --- | --- |
| 1 | Plan | LLM produces objectives, subtopics, research questions, prioritised search queries, expected information. | `planner.ts` |
| 2 | Search | Queries run through Tavily or Exa; sources are stored and de-duplicated by canonical URL. | `services/search.service.ts` |
| 3 | Read | Each source is read with Firecrawl (or the built-in safe fetcher), PDFs are text-extracted. Failures are logged as warnings and skipped. | `services/scraper.service.ts` |
| 4 | Extract | LLM extracts quoted findings per source, with category, importance and confidence. | `extractor.ts` |
| 5 | Verify | LLM reviews claim groups, flags conflicts, unsupported/outdated/single-source/biased claims, proposes verification queries and records gaps. `SUPPORTED` requires two independent sources. | `verifier.ts` |
| 6 | Follow-up | Verification queries run; then the gap hunter uses **tool calling** (`web_search` probe, `submit_followup_plan`) to check source availability and plan extra queries. Fresh queries run, new sources are read and extracted, and verification runs again. | `gapHunter.ts` |
| 7 | Analyse | Patterns, trends, comparisons, opportunities, risks, limitations, contradictions, insights and outlook. | `analyst.ts` |
| 8–9 | Report | LLM writes sections 1–10 from an evidence digest; the server validates citations, renumbers them, appends section 11 from the real source registry and stores word/citation counts. | `reportWriter.ts`, `services/report.service.ts` |
| 10–11 | Finalise | Stats, usage and completion are saved and broadcast to subscribers. | `orchestrator.ts` |

Depth presets (defined in `orchestrator.ts` `DEPTH_LIMITS`):

| Limit | Quick | Standard | Deep |
| --- | --- | --- | --- |
| Search queries | 4 | 6 | 9 |
| Sources read | 6 | 12 | 20 |
| Verification queries | 1 | 3 | 5 |
| Follow-up queries / rounds | 0 / 0 | 3 / 1 | 6 / 2 |
| Gap probe searches | 0 | 2 | 3 |
| LLM calls (hard cap) | 12 | 28 | 60 |

Other safeguards: at most `MAX_CONCURRENT_RESEARCH` active runs per user, per-hop SSRF checks on every fetched URL and redirect, webpage text is fenced as untrusted data in every prompt with instructions to ignore embedded directives, and `RESEARCH_MAX_LLM_CALLS` can override the per-project LLM cap.

## Getting started (local development)

Prerequisites: Node.js 20 or newer, npm 10+, and a PostgreSQL 14+ database.

1. **Install dependencies** (from the repository root):

   ```bash
   npm install
   ```

   The root `postinstall` script generates the Prisma client. If your npm setup skips install scripts, run `npm run prisma:generate` once by hand.

2. **Configure environment variables**:

   ```bash
   cp .env.example server/.env
   ```

   Then edit `server/.env`. At minimum set `DATABASE_URL`, `JWT_SECRET`, `LLM_API_KEY` (plus `LLM_MODEL` / `LLM_BASE_URL` if not OpenAI), and one search key (`TAVILY_API_KEY` or `EXA_API_KEY`). `FIRECRAWL_API_KEY` is recommended; without it the server falls back to its own safe webpage fetcher and PDF parser.

3. **Create the database schema**:

   ```bash
   npm run db:migrate
   ```

   This runs `prisma migrate deploy` and applies `server/prisma/migrations/20261223000000_init`.

4. **Start both apps**:

   ```bash
   npm run dev
   ```

   - Frontend: http://127.0.0.1:5173 (Vite proxies `/api` to the backend)
   - API: http://127.0.0.1:4000 — check http://127.0.0.1:4000/api/health to see which integrations are configured.

5. **Use it**: open http://127.0.0.1:5173, create an account, start a research project and watch the live view until the report is ready.

### Environment variables

All variables live in `.env.example`. The server loads `.env` from the repo root, then `server/.env`, then the current working directory (later files win). Vite reads `VITE_*` variables from `client/.env*`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string. |
| `JWT_SECRET` | yes (prod) | Token signing secret. In production the server refuses to start with the default or an empty value. |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d`. |
| `PORT` / `HOST` | no | API port (4000) and bind host (`127.0.0.1` in development, `0.0.0.0` in production). |
| `CORS_ORIGINS` | prod | Comma-separated allowed browser origins (default: the local Vite origins). |
| `ADMIN_EMAILS` | no | Comma-separated emails that get the `ADMIN` role on registration. |
| `LLM_API_KEY` | yes | API key for the LLM provider (`OPENAI_API_KEY` is accepted as a fallback). |
| `LLM_BASE_URL` | no | OpenAI-compatible base URL, default `https://api.openai.com/v1`. |
| `LLM_MODEL` | no | Model name, default `gpt-4o-mini`. |
| `LLM_TEMPERATURE`, `LLM_MAX_TOKENS`, `LLM_TIMEOUT_MS` | no | Optional model tuning; timeout defaults to 120000 ms. |
| `SEARCH_PROVIDER` | no | `tavily` (default) or `exa`. |
| `TAVILY_API_KEY` / `EXA_API_KEY` | one of them | Search provider key. |
| `TAVILY_API_URL`, `EXA_API_URL`, `FIRECRAWL_API_URL` | no | Endpoint overrides for proxies or gateways. |
| `FIRECRAWL_API_KEY` | recommended | Enables Firecrawl scraping. When empty, the built-in safe fetcher is used. |
| `MAX_CONCURRENT_RESEARCH` | no | Active research runs per user, default `2`. |
| `RESEARCH_MAX_LLM_CALLS` | no | Global override for the per-project LLM call cap. |
| `VITE_API_URL` | prod (client) | Backend base URL baked into the frontend build. Leave empty locally. |

Without `LLM_API_KEY` or a search key, the app still runs and `/api/health` reports the missing integration, but starting research ends with a clear configuration error in the project status instead of fabricated output.

### Root scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Runs API (`tsx watch`) and client (Vite) together. |
| `npm run build` | Builds the server (`prisma generate && tsc`) and the client (`tsc && vite build`). |
| `npm run start` | Starts the built API (`node server/dist/index.js`). |
| `npm run typecheck` | Type-checks both workspaces. |
| `npm run prisma:generate` | Generates the Prisma client from `server/prisma/schema.prisma` (runs automatically after `npm install`). |
| `npm run db:migrate` | Applies committed migrations to the database in `DATABASE_URL`. |
| `npm run db:migrate:dev` | `prisma migrate dev` for creating new migrations during development. |

## API reference

All research routes require `Authorization: Bearer <token>`. Errors use `{ "error": { "code", "message", "details?" } }`.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status and configured integrations. |
| `POST` | `/api/auth/register` | Create account → `{ token, user }`. |
| `POST` | `/api/auth/login` | Sign in → `{ token, user }`. |
| `GET` | `/api/auth/me` | Current user. |
| `GET` | `/api/research/overview` | Counters and recent projects for the dashboard. |
| `POST` | `/api/research` | Create and start a research project (question ≥ 10 chars; `depth`: `QUICK` \| `STANDARD` \| `DEEP`; other fields optional). |
| `GET` | `/api/research?search=&saved=true&limit=` | List / search the user's projects. |
| `GET` | `/api/research/:id` | Full project: plan, queries, sources, findings, report, activities. |
| `PATCH` | `/api/research/:id` | Rename (`{ title }`). |
| `DELETE` | `/api/research/:id` | Delete project and all related data. |
| `GET` | `/api/research/:id/status` | Status, current stage, stats, error. |
| `GET` | `/api/research/:id/activity` | Persisted activity log in chronological order. |
| `GET` | `/api/research/:id/stream` | SSE stream: `snapshot`, `status`, `activity`, `done` events + heartbeat. |
| `GET` | `/api/research/:id/report` | Report with references and per-source claims. |
| `POST` | `/api/research/:id/export` | `{ format: "markdown" \| "md" \| "json" }` → downloadable file. |
| `POST` / `DELETE` | `/api/research/:id/save` | Save / unsave a report. |
| `GET` | `/api/admin/overview` | Platform counters (ADMIN role only). |

Rate limits: 300 requests/min per IP on `/api`, 30 auth attempts per 15 min, 30 research creations per hour per user.

## Exporting and printing

- **Markdown / JSON**: produced by the server from the stored report and references (`POST /api/research/:id/export`).
- **PDF**: the report viewer's "Export PDF" opens the browser print dialog with print styles that hide the app chrome. Use "Save as PDF" in the dialog. Some browsers include the page URL/date in the margin unless "Headers and footers" is turned off.

## Security notes

- API keys stay on the server; only `VITE_API_URL` is exposed to the browser.
- Passwords are hashed with bcrypt (cost 12); login failures return a generic message.
- Every research lookup is scoped by `ownerId`; other users get `404`.
- External pages are untrusted input: their text is never treated as instructions, HTML is converted to text, and prompt blocks tell the model to ignore embedded directives.
- SSRF protection: only `http`/`https`, DNS resolution of every host, private/loopback/link-local/metadata ranges blocked, redirects followed manually with validation on each hop, response size caps.
- Research runs are bounded by depth limits and per-user concurrency. Runs interrupted by a restart are marked failed on boot so they never hang in a running state.

## Deployment

### Frontend → Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `client`. Enable "Include source files outside of the Root Directory in the Build Step" so the npm workspace install can reach the repo root, or set the Install Command to `cd .. && npm install`.
3. Build Command: `npm run build` (from `client/vercel.json`). Output Directory: `dist`. `client/vercel.json` adds the SPA rewrite to `index.html`.
4. Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com` (no trailing slash).
5. Deploy, then add the Vercel domain to `CORS_ORIGINS` on the backend.

### Backend → Render

1. Create a **PostgreSQL** instance on Render (the free plan works; note that free databases expire after 30 days).
2. Create a **Web Service** from this repository with:
   - **Root Directory**: `server`
   - **Build Command**: `npm install --include=dev && npx prisma generate && npm run build`
   - **Start Command**: `npx prisma migrate deploy && npm start`
   - **Health Check Path**: `/api/health`
3. Variables on the service:
   - `DATABASE_URL` — the internal connection string of the Render Postgres (use the internal URL, not the external one).
   - `NODE_ENV=production`
   - `JWT_SECRET` — long random string (e.g. `openssl rand -hex 48`).
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` (if not OpenAI; for Gemini use `https://generativelanguage.googleapis.com/v1beta/openai/`)
   - `SEARCH_PROVIDER` and `TAVILY_API_KEY` or `EXA_API_KEY`
   - `FIRECRAWL_API_KEY` (optional; without it the built-in safe fetcher is used)
   - Optional: `ADMIN_EMAILS`, `MAX_CONCURRENT_RESEARCH`, `JWT_EXPIRES_IN`
   - Do not set `PORT`; Render injects it and the server binds `0.0.0.0` in production.
4. Deploy and confirm `https://<service>.onrender.com/api/health` shows `"llm": true` and `"search": true` (`"firecrawl": true` only if a Firecrawl key is set).
5. In the Vercel project, set `VITE_API_URL=https://<service>.onrender.com` and redeploy the frontend.
6. Run with a single replica: live events (SSE) and active runs are held in process memory. If you scale out, add a shared pub/sub (e.g. Redis) and sticky sessions for `/api/research/:id/stream`.

**Render free plan notes:** the web service sleeps after 15 minutes without traffic, and the first request after that takes about a minute to wake. The free Postgres expires after 30 days; move the database to another host (e.g. Neon) or upgrade the plan before it expires, and update `DATABASE_URL`.

### Deploying elsewhere (Docker, VPS, Fly.io)

Run `npm install`, `npm run build` at the repo root; then on the server run `npx prisma migrate deploy -w server` (or `npm run db:migrate`) and `npm run start` with the environment variables above. Serve `client/dist` as static files with an SPA fallback to `index.html`.

## Project notes and limitations

- **No fabricated data.** If an external service is missing or fails, the run records a warning or fails with the provider's error; sources and references are always taken from real search and scrape results.
- **PDF export** is handled by the browser print dialog (see above).
- **Live updates** use an in-process event bus plus PostgreSQL-backed snapshots, so reconnecting clients catch up from the database. A single API instance is assumed.
- **Page reading**: Firecrawl is used when `FIRECRAWL_API_KEY` is set; otherwise the built-in fetcher reads HTML and PDFs directly. JavaScript-heavy pages may yield little text without Firecrawl.
- **Token usage** is tracked per project (`tokensUsed`, `llmCalls`) from provider `usage` fields when available.
- **Admin role** is only assigned at registration for emails listed in `ADMIN_EMAILS`.
