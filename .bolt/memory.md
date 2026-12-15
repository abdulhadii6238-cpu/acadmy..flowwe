# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — school attendance/verification management app.
- Architecture: Vite/React + Tailwind + Lucide frontend (Cloudflare Pages, `academyflow-z9u`, domain `https://academyflow-z9u.pages.dev`) + Cloudflare Worker backend (`https://academyflow-api.attendance-flow.workers.dev`) with D1 database (`academyflow-db`, bound as `DB`).
- Schema: 13 tables — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees.
- Current phase: getting Bolt Preview login working first; feature work deferred until that's confirmed.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Public diagnostics page at `/#/system-check` (no login): frontend status, API URL/mode (proxy vs production), Worker `/api/health`, connectivity/CORS status, re-run button, plain-language hints; displays only public values.
- Login page is the expected entry point in Preview.

## Decisions, constraints & rationale

- **Preview API issues — full diagnosis chain:** (1) CORS block because Worker allowlisted only the Pages domain, fixed with a dev-only Vite proxy forwarding same-origin `/api` to the Worker; API client uses the proxy in dev, absolute Worker URL in production builds (verified in bundle). (2) The client's own guard threw "API URL is not configured" in dev because an empty base (required for proxy routing) was treated as misconfigured — fixed so the guard only enforces a base URL in production builds; one line in the API client, no auth/feature changes.
- Login API request tested end-to-end on the Worker (live route, DB-backed rejection responses confirmed). `VITE_API_URL` set in project env for Preview; must stay in Pages env settings (read at build time). Worker `FRONTEND_ORIGIN` secret must exactly match the frontend origin (no trailing slash).
- Redeploy (when authorized): `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main` for auto-rebuild.
- Verification state: frontend type check pass, production build pass, Worker type check pass. Lint fails (9 errors, 9 warnings, pre-existing: unused variables in app store and Worker entry; hook-dep/fast-refresh warnings). Offer to clean unused variables not yet accepted.
- Hard constraints: no deployment to Cloudflare Pages, no changes to production database, Worker, auth logic, or secrets. Read-only DB — no mutations, no demo auth or login bypass. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys (including diagnostics output).
- Deployment prep (DEPLOYMENT.md + migrations 0001–0005, not executed): run migrations in order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/class_sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead — use for future repo syncs.

## Open questions & assumptions

- Awaiting user confirmation that login now succeeds in Preview after the guard fix (requires Preview panel refresh).
- Unresolved: whether user wants lint cleaned up before feature work.
- Unresolved: whether user will authorize executing the migration/seeding/bootstrap sequence (currently forbidden).
- Unknown: actual class/section seed data values (placeholders only in docs).