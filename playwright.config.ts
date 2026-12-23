import { defineConfig, devices } from '@playwright/test';

/** Requiere Supabase local y las apps compiladas: npm run build:web && npm run build:mobile-web */
const server = (command: string, port: number) => ({
  command,
  port,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  workers: 2,
  fullyParallel: true,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    actionTimeout: 10_000,
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    geolocation: { latitude: -12.12, longitude: -77.03 },
    permissions: ['geolocation'],
    // Permite usar un Chromium ya instalado en lugar del que descarga Playwright.
    ...(process.env.CHROMIUM_PATH
      ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } }
      : {}),
    screenshot: 'only-on-failure',
  },
  webServer: [
    server('npm run start -w merchant-web', 3000),
    server('npm run start -w admin-web', 3001),
    server('npx serve -s apps/customer-mobile/dist-web -l 3002', 3002),
    server('npx serve -s apps/courier-mobile/dist-web -l 3003', 3003),
  ],
});
