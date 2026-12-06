import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // relative base: works on GitHub Pages under /lad/ and in local preview
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
