# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — school attendance/verification management app (React/Vite + Tailwind, Lucide icons).
- Architecture: Vite/React frontend (Cloudflare Pages, `academyflow-z9u` project, domain `https://academyflow-z9u.pages.dev`) + Cloudflare Worker backend (`https://academyflow-api.attendance-flow.workers.dev`) with D1 database (`academyflow-db`, bound as `DB`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Current phase: production incident (misconfigured API URL) resolved and confirmed healthy. Immediate goal shifted to getting the app running in Bolt's built-in Preview; feature work deferred until Preview works.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page at `/#/system-check` (no login): shows frontend status, configured API URL, Worker `/api/health` response, connectivity/CORS status, re-run button, plain-language CORS hints; displays only public values.
- Login page is the expected entry point visible in Preview.

## Decisions, constraints & rationale

- Bolt Preview fix: Vite dev server was blocking Bolt's proxy hostname (allowedHosts). Fixed by configuring the dev server to listen on all interfaces and accept any forwarded preview hostname. Dev-only change; production build unaffected.
- `VITE_API_URL=https://academyflow-api.attendance-flow.workers.dev` already set correctly in the project's env file for Preview; no other settings or secrets touched. For Pages builds, this must remain set in project env settings (read at build time).
- Preview CORS caveat: Worker's `FRONTEND_ORIGIN` secret must exactly match the frontend origin (no trailing slash); Bolt preview origins change per session, so login testing in Preview may fail CORS even when the page loads — full login testing works on the deployed Pages domain.
- Redeploy (when authorized): `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main` for auto-rebuild.
- Verification state: frontend type check pass, production build pass, Worker type check pass. Lint fails (9 errors, 9 warnings, pre-existing: unused variables in app store and Worker entry; hook-dep/fast-refresh warnings). Offer to clean unused variables not yet accepted.
- Hard constraints: no deployment to Cloudflare Pages, no changes to production database or Worker while Preview work is in progress. Read-only DB — no mutations, no demo auth or login bypass. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys (including in diagnostics output).
- Deployment prep (DEPLOYMENT.md + migrations 0001–0005, not executed): run migrations in order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/class_sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead (files identical) — use for future repo syncs.

## Open questions & assumptions

- Unconfirmed: whether the app actually loads in Bolt Preview (login page visible) — user must reopen/refresh the Preview panel; not yet confirmed.
- Unconfirmed: whether user updated the Worker's `FRONTEND_ORIGIN` secret as instructed earlier; diagnostics page will show CORS failure if not.
- Unresolved: whether user wants lint cleaned up before feature work.
- Unresolved: whether user will authorize executing the migration/seeding/bootstrap sequence (currently forbidden).
- Unknown: actual class/section seed data values (placeholders only in docs).