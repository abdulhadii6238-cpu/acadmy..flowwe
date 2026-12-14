/**
 * Public system diagnostics — reachable without login via /#/system-check.
 * Shows frontend status, API URL configuration, Worker health and live API
 * connectivity. Displays only public values: the API URL is public by design
 * and no secret (token, password, AUTH_TOKEN_SECRET) is ever read or shown.
 */
import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, GraduationCap, Loader2, XCircle } from 'lucide-react';
import { ApiError, getApiBaseUrl, isApiUrlConfigured } from '../lib/api';

type CheckState = 'pending' | 'running' | 'ok' | 'fail';

interface HealthResult {
  state: CheckState;
  detail: string;
}

// Dev proxy target, shown for context only; the actual request is same-origin.
const WORKER_URL = getApiBaseUrl();

function Row({
  label, state, detail,
}: { label: string; state: CheckState; detail: string }) {
  const icon = state === 'running' ? <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
    : state === 'ok' ? <CheckCircle2 className="h-5 w-5 text-emerald-600" />
      : state === 'fail' ? <XCircle className="h-5 w-5 text-red-600" />
        : <Activity className="h-5 w-5 text-slate-300" />;
  const ring = state === 'ok' ? 'ring-emerald-200' : state === 'fail' ? 'ring-red-200' : 'ring-slate-200';
  return (
    <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ${ring}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="mt-0.5 break-words text-xs text-slate-500">{detail}</p>
        </div>
      </div>
    </div>
  );
}

export function SystemCheckPage() {
  const [health, setHealth] = useState<HealthResult>({ state: 'pending', detail: 'Not checked yet.' });

  const runChecks = useCallback(async () => {
    setHealth({ state: 'running', detail: 'Contacting the API worker…' });
    if (!isApiUrlConfigured()) {
      setHealth({ state: 'fail', detail: 'API URL is not configured. The frontend build has no VITE_API_URL set.' });
      return;
    }
    try {
      const res = await fetch('/api/health');
      if (!res.ok) {
        setHealth({ state: 'fail', detail: `Health endpoint returned HTTP ${res.status}.` });
        return;
      }
      const body = (await res.json()) as { ok?: unknown };
      if (body.ok === true) {
        setHealth({ state: 'ok', detail: `Worker responded {"ok":true} (API: ${WORKER_URL}). Connectivity is working.` });
      } else {
        setHealth({ state: 'fail', detail: 'Health endpoint responded, but with an unexpected payload.' });
      }
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Network request failed.';
      setHealth({
        state: 'fail',
        detail: `Cannot reach the API (target: ${WORKER_URL}). In development the request goes through the local /api proxy; in production this is either a network failure or a CORS rejection (the Worker allows only the exact configured frontend origin). Worker detail: ${msg}`,
      });
    }
  }, []);

  useEffect(() => { void runChecks(); }, [runChecks]);

  const apiConfigured = isApiUrlConfigured();
  const frontendOk = true; // if this page rendered, the frontend bundle is serving

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">System Diagnostics</h1>
            <p className="text-xs text-slate-500">Public status check — no sign-in required. No secrets are displayed.</p>
          </div>
        </div>

        <div className="space-y-3">
          <Row
            label="Frontend status"
            state={frontendOk ? 'ok' : 'fail'}
            detail={`Serving from ${window.location.origin}`}
          />
          <Row
            label="API URL configured"
            state={apiConfigured ? 'ok' : 'fail'}
            detail={apiConfigured
              ? WORKER_URL
              : 'VITE_API_URL is missing — the production build was made without it.'}
          />
          <Row label="Worker /api/health" state={health.state} detail={health.detail} />
        </div>

        {health.state === 'fail' && (
          <div className="mt-6 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              One or more checks failed. If the Worker itself is up but this page still fails,
              the Worker's <code className="rounded bg-red-100 px-1">FRONTEND_ORIGIN</code> secret
              must exactly match <code className="rounded bg-red-100 px-1">{window.location.origin}</code>
              {' '}— otherwise the browser blocks the response as a CORS error.
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => void runChecks()}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          <Activity className="h-4 w-4" /> Run checks again
        </button>

        <p className="mt-8 text-center text-xs text-slate-400">
          Database connectivity is intentionally not tested here — every data endpoint requires an
          authenticated session, and this page exposes no secrets.
        </p>
      </div>
    </div>
  );
}
