# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — school attendance/verification management app.
- Architecture: Vite/React + Tailwind + Lucide frontend (Cloudflare Pages, `academyflow-z9u`, domain `https://academyflow-z9u.pages.dev`) + Cloudflare Worker backend (`https://academyflow-api.attendance-flow.workers.dev`) with D1 database (`academyflow-db`, bound as `DB`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Core data model: classes → sections → students; class directory is shared by Classes page, Student forms, and Students Import (all reload from the same source after creates).

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page at `/#/system-check` (no login): frontend status, API URL/mode, Worker `/api/health`, connectivity/CORS, re-run button, plain-language hints; displays only public values.
- Classes page pattern: class cards with per-section student counts; admin-only "Add Class" button and per-card "Add Section" dialog with instant duplicate checking and 8-char section name cap (DB limit); empty state instructs admins how to create the first class.

## Decisions, constraints & rationale

- **Auth provider crash fixed** (provider nesting order); app renders to login page.
- **Classes/sections CRUD added:** admin-only create-class (name, optional homeroom teacher, room) and create-section endpoints on existing tables — no schema changes. Duplicates rejected case-insensitively (sections per class only). Both actions audit-logged. Archiving (not deletion) retires classes, preserving students/historical attendance.
- **"Not found" on Add Class = stale deployed Worker.** Verified via live test request: new route returns "Not found" in production though source is correct (type-check passes). Fix requires redeploying the Worker.
- **Workspace has no Cloudflare credentials** — `wrangler deploy` fails on missing token. Deployment must happen either by the user running `cd worker && npx wrangler deploy`, or by adding a `CLOUDFLARE_API_TOKEN` secret (Workers + D1 edit scope) to the Bolt project, after which the assistant can deploy and verify.
- **Preview API setup:** dev-only Vite proxy forwards same-origin `/api` to the Worker; API client uses proxy in dev, absolute Worker URL in production builds. `VITE_API_URL` stays in Pages env settings (build-time). Worker `FRONTEND_ORIGIN` secret must exactly match frontend origin (no trailing slash).
- Redeploy frontend: `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main`. Worker deploy: `npx wrangler deploy` from `worker/`.
- Verification status: frontend/Worker type checks pass; production build passes. Lint still fails (9 errors, 9 warnings, pre-existing unused variables + hook-dep/fast-refresh warnings).
- Hard constraints: no deployment to Cloudflare Pages or Worker without authorization, no production DB changes, no changes to auth logic or secrets. Read-only DB except through implemented API endpoints — no demo auth or login bypass. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys.
- Deployment prep (DEPLOYMENT.md + migrations 0001–0005, not executed): run migrations in order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead — use for future repo syncs.

## Open questions & assumptions

- **Blocked on user:** Worker redeploy not done — no credentials in workspace. Waiting on either user running `npx wrangler deploy` from `worker/` or adding a `CLOUDFLARE_API_TOKEN` secret to this project. Once deployed, verify class/section creation end-to-end (user suggested Grade 9/10 with sections A/B/C as possible test data; real values may differ).
- No migrations or data deletion are authorized/needed for the Add Class fix — endpoints work on existing tables.
- Unresolved: whether user wants lint cleaned up before further work.
- Unresolved: whether user will authorize executing the full migration/seeding/bootstrap sequence later.