import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { port: 5188 }, preview: { port: 5189 }, worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 2000 } });
