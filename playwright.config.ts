import { defineConfig, devices } from '@playwright/test';

// Крос-браузерне тестування: Chromium, Firefox, WebKit (рушій Safari) на телефоні, планшеті й десктопі.
const sizes = { phone: { width: 393, height: 852 }, small: { width: 375, height: 667 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const engines = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list'], ['json', { outputFile: 'report/e2e.json' }]],
  use: { baseURL: 'http://localhost:4173/' },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: Object.entries(engines).flatMap(([engine, device]) =>
    Object.entries(sizes).map(([size, viewport]) => ({ name: `${engine}-${size}`, use: { ...device, viewport } })),
  ),
});
