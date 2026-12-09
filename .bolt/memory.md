# Project memory

## Product intent & audience

- Project: **AcademyFlow** (repo: `ahadg0045-ui/acadmy..flow`, main branch) — existing app being continued in this workspace, not greenfield.
- Architecture: React/Vite frontend + Cloudflare Worker backend with a Cloudflare D1 database (`academyflow-db`, already bound as `DB`).
- Domain: school attendance/verification management — classes, class_sections, staff, students, attendance_sessions/records, verifications, call_jobs, call_notes, settings, audit_events, login_throttle, monthly_fees (13 tables total).
- Current phase: verification/continuity and deployment-prep reporting; user reads reports but forbids mutations.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- No visual/UX details inspected yet; nothing redesigned per user instruction.

## Decisions, constraints & rationale

- Workspace cannot git clone directly; main branch is fetched as a GitHub archive instead (files identical). Use this method for future repo syncs.
- Strict read-only constraint from user: no code edits, no SQL execution, no deploys. Reports only.
- Deployment knowledge (from DEPLOYMENT.md + migrations 0001–0005, not yet executed):
  - Migrations must run strictly in order 0001→0005 via `wrangler d1 execute academyflow-db --remote --file=...`; later ones alter/rebuild earlier tables (0003 rebuilds `audit_events` from 0002; 0004 adds `staff.token_version`; 0005 adds `monthly_fees` + `archived` columns).
  - Post-migration verification: 13 tables + one seeded `settings` row.
  - Seeding: classes/class_sections inserted manually via SQL (arbitrary unique string IDs); students require valid section IDs.
  - Admin bootstrap: no signup path exists; use `worker/scripts/bootstrap-admin.ts` (name, email, phone, password) which prints a ready-to-run wrangler command with a PBKDF2 hash; script should be deleted after use. Account recovery = re-run script, `UPDATE staff` with new hash + `token_version` bump to invalidate sessions.
- Health status as of last check:
  - Frontend type check: pass; frontend production build: pass; Worker type check: pass.
  - Lint **fails** (9 errors, 9 warnings) — pre-existing: 2 unused-variable errors in app store file, 2 unused-type errors in Worker entry, hook-dependency/fast-refresh warnings.
  - Offer to clean unused variables made but not yet accepted.

## Open questions & assumptions

- Assumption: lint failures are pre-existing in the repo, not introduced by the workspace.
- Unresolved: whether user wants lint cleaned up before feature work.
- Unresolved: whether user will later authorize executing the migration/seeding/bootstrap sequence (currently forbidden); DB ID `0c0a3bb5-d264-4424-b28e-6eb5d33a8875` recorded for that eventuality.
- Unknown: actual class/section seed data values (placeholders only in docs).