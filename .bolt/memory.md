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

- **Auth provider crash fixed:** app previously crashed on load ("useAuth must be used within AuthProvider") due to provider nesting order — app store mounted outside the auth provider. Fixed; app now renders to login page.
- **Classes/sections CRUD added:** Worker had tables but no create endpoints; new admin-only create-class (name, optional homeroom teacher, room) and create-section endpoints added on existing tables — no schema changes. Duplicates rejected case-insensitively (sections per class only). Both actions write to the existing audit trail. Creation is additive only; archiving (not deletion) retires classes, preserving students/historical attendance.
- **Preview API setup:** dev-only Vite proxy forwards same-origin `/api` to the Worker; API client uses proxy in dev, absolute Worker URL in production builds. `VITE_API_URL` must stay in Pages env settings (build-time). Worker `FRONTEND_ORIGIN` secret must exactly match frontend origin (no trailing slash).
- Redeploy frontend: `npm run build` then `npx wrangler pages deploy dist --project-name=academyflow-z9u`, or push to `main`. Worker deploy: `npx wrangler deploy` from `worker/`.
- Verification status: frontend/Worker type checks pass; production build passes. Lint still fails (9 errors, 9 warnings, pre-existing unused variables + hook-dep/fast-refresh warnings).
- Hard constraints: no deployment to Cloudflare Pages or Worker without authorization, no production DB changes, no changes to auth logic or secrets. Read-only DB except through implemented API endpoints — no demo auth or login bypass. Never expose `AUTH_TOKEN_SECRET`, passwords, tokens, or keys.
- Deployment prep (DEPLOYMENT.md + migrations 0001–0005, not executed): run migrations in order via `wrangler d1 execute academyflow-db --remote --file=...`; verify 13 tables + one seeded `settings` row; seed classes/sections manually (arbitrary unique IDs), students need valid section IDs.
- Admin bootstrap: no signup path; `worker/scripts/bootstrap-admin.ts` prints a ready wrangler command with a PBKDF2 hash; delete script after use. Recovery = re-run + `UPDATE staff` with new hash + `token_version` bump.
- Workspace can't git clone; fetch main branch as GitHub archive instead — use for future repo syncs.

## Open questions & assumptions

- **Pending user action:** Worker must be redeployed (`npx wrangler deploy` from `worker/`) for the new class/section create endpoints to exist in production; live Worker currently rejects them as unknown routes. Confirm whether user authorizes this.
- Unresolved: whether user wants lint cleaned up before further work.
- Unresolved: whether user will authorize executing the migration/seeding/bootstrap sequence.
- Unknown: actual class/section seed data values (placeholders only in docs); user suggested examples Grade 9/10 with sections A/B/C but real data may differ.