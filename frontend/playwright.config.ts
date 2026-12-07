import { defineConfig, devices } from '@playwright/test'

/**
 * Сквозной смоук-тест в настоящем браузере.
 * По умолчанию идёт на локальный dev-сервер (нужны запущенные API и `npm run dev`),
 * а E2E_BASE_URL=https://crm-webinaction.vercel.app проверит живое демо.
 * SCREENSHOTS=1 заодно обновит скриншоты для README.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts', // не *.spec.ts, чтобы эти тесты не подхватил Vitest
  timeout: 120_000, // бесплатный сервер API просыпается до минуты
  expect: { timeout: 90_000 },
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
})
