import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, the browser talks to Vite (port 5173) and Vite forwards /api to the api-gateway.
// This avoids CORS, because the browser only ever sees one origin.
// The gateway runs on 8090 (fc-api-gateway, or the whole system with flashcards/local-dev).
// Set VITE_API_TARGET (environment or .env.local) to use another gateway address.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_TARGET || 'http://localhost:8090',
          changeOrigin: true,
        },
      },
    },
  };
});