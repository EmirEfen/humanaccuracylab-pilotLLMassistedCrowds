import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite + React SPA per spec (explicitly not Next.js).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Lets `npm run dev` hit local Netlify functions when running
      // `netlify dev` alongside `vite` is not used; instead we proxy
      // straight to the deployed/dev functions path during local dev.
      '/.netlify/functions': {
        target: 'http://localhost:9999',
        changeOrigin: true
      }
    }
  }
});
