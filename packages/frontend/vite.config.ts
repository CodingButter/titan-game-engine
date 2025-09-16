import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react()
  ],
  optimizeDeps: {
    include: ['monaco-editor']
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022'
  },
  resolve: {
    alias: {
      '@': '/src',
      '@game-engine/engine': '../engine/src',
      '@game-engine/editor': '../editor/src',
      '@game-engine/shared': '../shared/src'
    }
  }
});