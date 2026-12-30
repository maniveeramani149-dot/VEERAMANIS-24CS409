import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Keep browser API requests same-origin in development without hardcoding API URLs.
    proxy: {
      '/api': { target: 'http://127.0.0.1:5000', ws: true },
    },
  },
});
