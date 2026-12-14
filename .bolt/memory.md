# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — school attendance/verification management app.
- Architecture: Vite/React + Tailwind + Lucide frontend (Cloudflare Pages, `academyflow-z9u`, domain `https://academyflow-z9u.pages.dev`) + Cloudflare Worker backend (`https://academyflow-api.attendance-flow.workers.dev`) with D1 database (`academyflow-db`, bound as `DB`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Current phase: Bolt Preview functionality is the active focus; feature work deferred until Preview login works.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page at `/#/system-check` (no login): shows frontend status, API URL/mode (proxy vs production), Worker `/api/health`, connectivity/CORS status, re-run button, plain-language hints; displays only public values.
- Login page is the expected entry point visible in Preview.

## Decisions, constraints & rationale

- **Preview login root cause (diagnosed):** CORS block — Worker allowlists only `https://academyflow-z9u.pages.dev`; Bolt Preview origins are per-session, so browser discarded Worker responses and the app showed "Cannot reach the server." Worker URL itself was always correct/reachable (health returns `{"ok":true}`).
- **Fix (dev-only):** Vite dev proxy forwards same-origin `/api` requests to the Worker in development; API client targets the proxy in dev, keeps the absolute Worker URL in production builds (verified in bundle). No wildcard CORS added; credentials handling unchanged. Diagnostics page now goes through the same path and indicates which mode it tests.
- `VITE_API_URL` set correctly in the project env file for Preview; must remain set in Pages project env settings (read at build time). Worker `FRONTEND_ORIGIN` secret must exactly match frontend origin (no trailing slash) for deployed-domain requests.
- Redeploy (when authorized): `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main` for auto-rebuild.
- Verification state: frontend type check pass, production build pass, Worker type check pass. Lint fails (9 errors, 9 warnings, pre-existing: unused variables in app store and Worker entry; hook-dep/fast-refresh warnings). Offer to clean unused variables not yet accepted.
- Hard constraints: no deployment to Cloudflare Pages, no changes to production database, Worker, auth logic, or secrets. Read-only DB — no mutations, no demo auth or login bypass. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys (including diagnostics output).
- Deployment prep (DEPLOYMENT.md + migrations 0001–0005, not executed): run migrations in order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/class_sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead — use for future repo syncs.

## Open questions & assumptions

- Unconfirmed: whether login now succeeds in Preview after the dev-proxy fix — user must restart/refresh the Preview panel and test.
- Unresolved: whether user wants lint cleaned up before feature work.
- Unresolved: whether user will authorize executing the migration/seeding/bootstrap sequence (currently forbidden).
- Unknown: actual class/section seed data values (placeholders only in docs).