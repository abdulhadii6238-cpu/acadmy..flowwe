import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { SystemCheckPage } from './pages/SystemCheckPage.tsx';
import './index.css';

// Public diagnostics route (no auth). Uses the URL hash so it works on any
// static host without server-side routing rules.
const hash = window.location.hash.replace(/^#/, '');
const isSystemCheck = hash === 'system-check' || window.location.pathname === '/system-check';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSystemCheck ? <SystemCheckPage /> : <App />}
  </StrictMode>
);
