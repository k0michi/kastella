import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

// https://electron-vite.org/config/
export default defineConfig({
  main: {
    build: {
      outDir: 'dist/main',
      lib: { entry: 'src/main/main.ts' }
    }
  },
  preload: {
    build: {
      outDir: 'dist/preload',
      lib: { entry: 'src/main/preload.ts' }
    }
  },
  renderer: {
    root: '.',
    base: './',
    publicDir: 'public',
    plugins: [react()],
    build: {
      outDir: 'dist/renderer',
      target: 'esnext',
      rollupOptions: { input: 'index.html' }
    }
  }
});
