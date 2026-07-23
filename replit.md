# StudyFlow

A full-stack student productivity web application with dashboard, subject management, timetable, assignment tracker, GPA calculator, to-do list, goal setter, and Pomodoro timer.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/studyflow run dev` — run the React frontend (served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui, wouter routing
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Charts: Recharts
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle table definitions (subjects, timetable, assignments, grades, todos, goals, pomodoro)
- `artifacts/api-server/src/routes/` — Express route handlers (subjects, timetable, assignments, grades, todos, goals, pomodoro, dashboard)
- `artifacts/studyflow/src/` — React frontend (pages, components)

## Architecture decisions

- OpenAPI-first: all API contracts defined in `lib/api-spec/openapi.yaml` first, then code-generated into React hooks (`@workspace/api-client-react`) and Zod validators (`@workspace/api-zod`)
- Dashboard endpoint aggregates data from all tables in a single request
- Pomodoro timer is entirely client-side (useState + setInterval); only completed sessions are persisted via API
- Grade entries upsert by semester for GPA calculation
- Subjects have color codes used consistently across timetable, assignments, and subject cards

## Product

StudyFlow gives university students a single place to manage their academic life:
- **Dashboard** — today's schedule, upcoming assignments, active todos, GPA, and Pomodoro count
- **Subjects** — subject cards with study notes, filtered assignments, and timetable entries per subject
- **Timetable** — weekly calendar view with daily breakdown
- **Assignments** — kanban board (Not Started / In Progress / Completed) with priority badges
- **GPA Tracker** — grade entry table with live GPA calculation and semester breakdown chart
- **To-Do List** — task list with category filters (Personal / Urgent / Study Session)
- **Goals** — short-term and long-term goals with subtask checklists and progress tracking
- **Pomodoro** — customizable focus timer with session counter and Web Audio API notifications

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, run codegen before touching backend or frontend code
- After changing `lib/db/src/schema/`, run `pnpm run typecheck:libs` before leaf artifact checks (stale declarations)
- The `grades/summary` route must appear before `grades/:id` in the router to avoid Express matching "summary" as an id
- Pomodoro sessions are upserted by date — logging a session on an existing date increments its counts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
