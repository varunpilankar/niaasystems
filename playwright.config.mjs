import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  snapshotPathTemplate: 'tests/__screenshots__/{arg}{ext}',
  use: { baseURL: 'http://localhost:4173', contextOptions: { reducedMotion: 'reduce' },
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'npm run build && npx serve dist -l 4173', url: 'http://localhost:4173', reuseExistingServer: false },
});
