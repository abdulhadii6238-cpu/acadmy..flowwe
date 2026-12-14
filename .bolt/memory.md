# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — existing school attendance/verification management app being continued in this workspace.
- Architecture: React/Vite frontend (Cloudflare Pages, `academyflow-z9u` project, domain `https://academyflow-z9u.pages.dev`) + Cloudflare Worker backend (`https://academyflow-api.attendance-flow.workers.dev`) with D1 database (`academyflow-db`, bound as `DB`; ID `0c0a3bb5-d264-4424-b28e-6eb5d33a8875`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Current phase: production incident resolved (API URL misconfiguration); user plans feature work next, after diagnostics confirmed healthy.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page exists at `/#/system-check` (no login): shows frontend status, configured API URL, Worker `/api/health` response, connectivity/CORS status, re-run button, and plain-language CORS hints. Displays only public values.

## Decisions, constraints & rationale

- API URL fix: API base is read from `VITE_API_URL` at build time; deployed build originally shipped empty. Fixed by setting it in a build env file + adding a fallback in the API client; confirmed embedded in bundle. Pages builds must keep `VITE_API_URL=https://academyflow-api.attendance-flow.workers.dev` in project env settings.
- Worker CORS: Worker accepts only its configured frontend origin via a `FRONTEND_ORIGIN` secret — must exactly equal `https://academyflow-z9u.pages.dev` (no trailing slash). User was told to verify/update it in the Cloudflare dashboard; confirmation not yet received. No Worker code changed.
- Redeploy: `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main` for auto-rebuild via GitHub integration.
- Verification status: frontend type check pass, production build pass, Worker type check pass. Lint still fails (9 errors, 9 warnings, pre-existing: unused variables in app store and Worker entry; hook-dependency/fast-refresh warnings). Offer to clean unused variables not yet accepted.
- Read-only data constraint: no DB mutations; do not modify/delete data. No demo auth or login bypass permitted; auth security unchanged. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys (including in diagnostics output).
- Deployment prep (from DEPLOYMENT.md + migrations 0001–0005, not yet executed): run migrations in strict order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/class_sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; use `worker/scripts/bootstrap-admin.ts` which prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead (files identical) — use for future repo syncs.

## Open questions & assumptions

- Unconfirmed: whether user updated the Worker's `FRONTEND_ORIGIN` secret as instructed; diagnostics page will show CORS failure if not.
- Unresolved: whether user wants lint cleaned up before feature work.
- Unresolved: whether user will authorize executing the migration/seeding/bootstrap sequence (currently forbidden).
- Unknown: actual class/section seed data values (placeholders only in docs).