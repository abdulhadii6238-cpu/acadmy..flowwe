# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — school attendance/verification management app.
- Architecture: Vite/React + Tailwind + Lucide frontend (Cloudflare Pages, `academyflow-z9u`) + Cloudflare Worker backend with D1 database (`academyflow-db`, bound as `DB`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Core data model: classes → sections → students; class directory is shared by Classes page, Student forms, and Students Import (all reload from the same source after creates).

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page at `/#/system-check` (no login): frontend status, API URL/mode, Worker health, connectivity/CORS, re-run button, plain-language hints; displays only public values.
- Classes page pattern: class cards with per-section student counts; admin-only "Add Class" button and per-card "Add Section" dialog with instant duplicate checking and 8-char section name cap (DB limit); empty state guides admins to create the first class.

## Decisions, constraints & rationale

- **Cloudflare Vite plugin in dev:** Preview runs Worker code locally via `@cloudflare/vite-plugin`. A prior startup failure ("Cannot find workerd executable") was a partial install — the nested `@cloudflare/workerd-linux-64` binary was missing. Fixed by `npm ci` against the existing lockfile; binary verified working. No config, D1, auth, or deployment changes were involved.
- **Auth provider crash fixed** (provider nesting order); app renders to login page.
- **Classes/sections CRUD:** admin-only create-class and create-section endpoints on existing tables — no schema changes. Duplicates rejected case-insensitively (sections per class only). Both audit-logged. Archiving (not deletion) retires classes, preserving students/historical attendance.
- **Stale Worker deploy issue:** previously a new route returned "Not found" in production though source was correct — fixed by redeploying the Worker.
- **Preview API setup:** dev-only Vite proxy forwards same-origin `/api` to the Worker; API client uses proxy in dev, absolute Worker URL in production. `VITE_API_URL` lives in Pages env settings (build-time). Worker `FRONTEND_ORIGIN` secret must exactly match frontend origin (no trailing slash).
- Deploy commands: frontend `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u` (or push to `main`); Worker `nwrangler deploy` from `worker/`.
- Workspace has no Cloudflare credentials — `wrangler deploy` fails on missing token. Deployment needs either the user running it or a `CLOUDFLARE_API_TOKEN` secret (Workers + D1 scope) added to the Bolt project.
- Verification status: frontend/Worker type checks and production build pass. Lint still fails (9 errors, 9 warnings — pre-existing unused variables + hook-dep/fast-refresh warnings).
- Hard constraints: no deployment or production DB changes without authorization; no changes to auth logic or secrets; read-only DB except via implemented API endpoints; never expose credentials.
- Migrations 0001–0005 (DEPLOYMENT.md, not executed): run in order via `wrangler d1 execute academyflow-db --remote`; verify 13 tables + one seeded `settings` row; seed classes/sections/students manually with valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive for repo syncs.

## Open questions & assumptions

- **Blocked on user:** redeploying the Worker (no credentials in workspace) — waiting on user deploy or `CLOUDFLARE_API_TOKEN` secret. After deploy, verify class/section creation end-to-end (user floated Grade 9/10 with sections A/B/C as possible test data).
- User asked to restart Preview to confirm the workerd fix works — confirmation still pending.
- Unresolved: whether user wants lint cleaned up before further work.
- Unresolved: whether user will authorize the full migration/seeding/bootstrap sequence later.