import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5174,
    proxy: {
      '/api/v1': 'http://127.0.0.1:18081',
      '/api': 'http://127.0.0.1:15002',
      '/uploads': 'http://127.0.0.1:15002',
      '/static/uploads': 'http://127.0.0.1:15002',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
