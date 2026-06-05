import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const target = process.env.APP_TARGET ?? 'user';

export default defineConfig({
  base: './',
  plugins: [react()],
  root: target === 'admin' ? 'admin' : '.',
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: target === 'admin' ? '../dist-admin' : 'dist-user',
    emptyOutDir: true,
  },
});
