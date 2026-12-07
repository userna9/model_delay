import { defineConfig } from 'vite';

function normalizeBase(raw) {
  if (!raw || raw === '.' || raw === './') return './';
  const clean = `/${raw.replace(/^\/+|\/+$/g, '')}/`;
  return clean === '//' ? '/' : clean;
}

export default defineConfig({
  base: normalizeBase(process.env.VITE_BASE),
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
});
