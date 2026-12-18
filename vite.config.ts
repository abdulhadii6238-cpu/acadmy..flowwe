import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

import { cloudflare } from "@cloudflare/vite-plugin";

// Development-only: route same-origin /api requests to the real Worker so the
// app works in hosts whose origin the Worker's CORS allowlist does not include
// (e.g. the Bolt Preview proxy). The browser sees a same-origin request, so no
// CORS check applies. Production builds keep the absolute VITE_API_URL.
const API_TARGET = 'https://academyflow-api.attendance-flow.workers.dev';

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), cloudflare()],
  // Bolt Preview loads the app through a proxy that forwards a different
  // origin; allow it or Vite rejects the connection.
  server: {
    host: true,
    allowedHosts: true,
    proxy: command === 'serve'
      ? { '/api': { target: API_TARGET, changeOrigin: true, secure: true } }
      : undefined,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
}));
