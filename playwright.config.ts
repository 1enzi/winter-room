import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 60000,
  use: {
    baseURL: process.env.ROOM_URL || 'http://127.0.0.1:5186/',
    channel: process.env.CHROME ? 'chrome' : undefined,
  },
  webServer: process.env.ROOM_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 5186 --strictPort',
        url: 'http://127.0.0.1:5186/',
      },
})
