import { defineConfig, devices } from '@playwright/test';
import { loadLocalSupabaseEnv } from './e2e-real/env';

/**
 * E2E em MODO REAL contra o Supabase LOCAL (ver e2e-real/README.md).
 * As variaveis do webServer vem do processo, que no Vite tem prioridade sobre arquivos .env/.env.local.
 */
const PORT = 5299;
const sb = loadLocalSupabaseEnv();

export default defineConfig({
  testDir: './e2e-real',
  globalSetup: './e2e-real/global-setup.ts',
  outputDir: './test-results-real',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: process.env.CI ? 2 : 4,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-real' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  webServer: {
    command: process.env.E2E_BUILD
      ? `npx vite build --outDir dist-e2e-real && npx vite preview --outDir dist-e2e-real --port ${PORT} --strictPort`
      : `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !!process.env.PW_REUSE_SERVER,
    timeout: 120_000,
    env: {
      VITE_IS_DEMO_MODE: 'false',
      VITE_SKIP_LOGIN: 'false',
      VITE_SUPABASE_URL: sb.apiUrl,
      VITE_SUPABASE_ANON_KEY: sb.anonKey,
      VITE_OPENROUTER_API_KEY: '',
      CHOKIDAR_USEPOLLING: 'true',
      CHOKIDAR_INTERVAL: '1000',
    },
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
