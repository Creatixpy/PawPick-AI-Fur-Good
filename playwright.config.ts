import { defineConfig, devices } from '@playwright/test'
const local = 'http://127.0.0.1:3036'
const baseURL = process.env.PAWPICK_TEST_URL || local
export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 2,
  timeout: 120000,
  expect: { timeout: 18000 },
  reporter: 'list',
  webServer: !process.env.PAWPICK_TEST_URL
    ? {
        command: 'pnpm start -H 127.0.0.1 -p 3036',
        url: local,
        reuseExistingServer: false,
        timeout: 90000,
      }
    : undefined,
  use: {
    baseURL,
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PAWPICK_CHROMIUM },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 960 }, browserName: 'chromium' } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, browserName: 'chromium' },
    },
  ],
})
