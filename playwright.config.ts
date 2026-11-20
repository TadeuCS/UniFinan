import { defineConfig, devices } from '@playwright/test';

const PORT = 5199;

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  workers: process.env.CI ? 2 : 4,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // HashRouter: as rotas ficam em `/#/rota`. Um baseURL terminando em `/#` perde o hash
    // na resolucao de URLs relativas do Playwright, entao use o helper `go()` (e2e/fixtures.ts).
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    // fixo: testes de data (dia local x UTC) nao podem depender do fuso do runner
    timezoneId: 'America/Sao_Paulo',
  },
  webServer: {
    // E2E_BUILD=1: valida o build de producao (sem StrictMode duplo) em vez do dev server
    command: process.env.E2E_BUILD
      ? `npx vite build && npx vite preview --port ${PORT} --strictPort`
      : `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !!process.env.PW_REUSE_SERVER,
    timeout: 120_000,
    env: {
      VITE_IS_DEMO_MODE: 'true',
      VITE_SKIP_LOGIN: 'true',
      // chave fake: os testes interceptam openrouter.ai e nunca chamam a API real
      VITE_OPENROUTER_API_KEY: 'sk-or-test',
      // evita ENOSPC (limite de inotify) quando varios agentes/vites rodam em paralelo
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
