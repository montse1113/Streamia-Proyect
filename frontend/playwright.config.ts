import { defineConfig, devices } from '@playwright/test'

// E2E tests run against the real frontend and backend
export default defineConfig({
  testDir: './e2e',
  // html report to see what passed and what failed
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    // keep the trace only when a test fails
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // starts Vite if it is not running, the backend must be running already
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
