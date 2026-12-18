import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3187'

export default defineConfig({
  testDir: './e2e',
  workers: 2,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
    colorScheme: 'light',
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm start --hostname 127.0.0.1 --port 3187',
    url: baseURL,
    env: { LLM_API_KEY: '' },
    reuseExistingServer: false,
  },
})
