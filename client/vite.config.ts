import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5175,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3100',
        changeOrigin: false,
      },
      '/sandbox.html': {
        target: 'http://127.0.0.1:3100',
        changeOrigin: false,
      },
      '/sandbox-runtime.js': {
        target: 'http://127.0.0.1:3100',
        changeOrigin: false,
      },
    },
  },
});
