import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

// Stable builds must be requested explicitly (see package.json)
const channel = process.env.KASTELLA_CHANNEL === 'stable' ? 'stable' : 'dev';

// https://electron-vite.org/config/
export default defineConfig({
  main: {
    define: { __CHANNEL__: JSON.stringify(channel) },
    plugins: [{
      // Lets forge.config.js check which channel was built
      name: 'emit-channel',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'channel.txt', source: channel });
      }
    }],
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
    plugins: [react(), {
      // React Refresh needs an inline script. Only for the development server
      name: 'allow-inline-scripts',
      apply: 'serve',
      transformIndexHtml: html => html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    }],
    build: {
      outDir: 'dist/renderer',
      target: 'esnext',
      rollupOptions: { input: 'index.html' }
    }
  }
});
