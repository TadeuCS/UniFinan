import { test as base, expect, type Page, type Request } from '@playwright/test';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { loadLocalSupabaseEnv } from './env';

/**
 * Fixtures da suite e2e em MODO REAL (Supabase local).
 * - `user`: usuario unico por teste, criado pela Admin API (service role, so no Node) e apagado no fim
 *   (on delete cascade leva os dados). Usuarios distintos => testes paralelos sem reset de banco.
 * - `app`: pagina ja autenticada (sessao injetada no localStorage antes do 1o load) e com o shell pronto.
 * - `db`: consultas com service role (fonte de verdade do que foi gravado).
 * - `errors`: erros de console/pageerror do app.
 */
export const SB = loadLocalSupabaseEnv();
/** Chave de sessao do supabase-js: `sb-<1o segmento do hostname>-auth-token` (hostname 127.0.0.1). */
export const AUTH_STORAGE_KEY = `sb-${new URL(SB.apiUrl).hostname.split('.')[0]}-auth-token`;
export const PASSWORD = 'E2e-real-Senha!42';

export const adminClient = (): SupabaseClient =>
  createClient(SB.apiUrl, SB.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

export interface RealUser {
  id: string;
  email: string;
  session: Session;
}

type Table = 'accounts' | 'transactions' | 'credit_cards' | 'categories' | 'goals';
// Linhas do banco sao dinamicas (snake_case); os testes leem campos pontuais.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export class Db {
  constructor(readonly admin: SupabaseClient) {}
  /** Linhas de `table` do usuario (service role ignora RLS, entao filtramos por user_id). */
  async rows(table: Table, userId: string): Promise<Row[]> {
    const { data, error } = await this.admin.from(table).select('*').eq('user_id', userId).order('created_at');
    if (error) throw new Error(`db.rows(${table}): ${error.message}`);
    return data ?? [];
  }
  async account(userId: string, name: string): Promise<Row | undefined> {
    return (await this.rows('accounts', userId)).find((a) => a.name === name);
  }
  async balance(userId: string, name: string): Promise<number | undefined> {
    const a = await this.account(userId, name);
    return a ? Number(a.balance) : undefined;
  }
  async txs(userId: string, descriptionLike?: string | RegExp): Promise<Row[]> {
    const all = await this.rows('transactions', userId);
    if (!descriptionLike) return all;
    return all.filter((t) =>
      typeof descriptionLike === 'string' ? t.description.includes(descriptionLike) : descriptionLike.test(t.description),
    );
  }
}

/** Cria um usuario confirmado e devolve a sessao (signInWithPassword no Node). */
export async function createUser(label = 'u'): Promise<RealUser> {
  const admin = adminClient();
  const email = `e2e-${label}-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  const anon = createClient(SB.apiUrl, SB.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s, error: e2 } = await anon.auth.signInWithPassword({ email, password: PASSWORD });
  if (e2 || !s.session) throw new Error(`signIn: ${e2?.message}`);
  return { id: data.user.id, email, session: s.session };
}

export async function deleteUser(id: string) {
  await adminClient().auth.admin.deleteUser(id);
}

/** Bloqueia rede externa e substitui a fonte de icones (mesmo padrao da suite demo). */
async function hermetic(page: Page) {
  await page.context().route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
  await page.context().route(/fonts\.googleapis\.com/, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '.material-symbols-rounded{display:inline-block;width:1em;height:1em;overflow:hidden;white-space:nowrap;line-height:1;vertical-align:middle;}',
    }),
  );
}

/** Injeta a sessao uma unica vez por teste (sobrevive a reload; um logout nao e desfeito pela injecao). */
export async function injectSession(page: Page, session: Session) {
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem('__e2e_session')) return;
      sessionStorage.setItem('__e2e_session', '1');
      localStorage.setItem(key, value);
    },
    [AUTH_STORAGE_KEY, JSON.stringify(session)] as const,
  );
}

/** Conta requisicoes /rest/v1 em voo para esperar as gravacoes (fire-and-forget no app) antes de um reload. */
function trackRest(page: Page) {
  const inflight = new Set<Request>();
  const isRest = (r: Request) => r.url().includes('/rest/v1/');
  page.on('request', (r) => isRest(r) && inflight.add(r));
  page.on('requestfinished', (r) => inflight.delete(r));
  page.on('requestfailed', (r) => inflight.delete(r));
  return inflight;
}
const restTrackers = new WeakMap<Page, Set<Request>>();

/** Prepara uma pagina extra (outro contexto/sessao): rede hermetica + rastreio de gravacoes para `settle`. */
export async function preparePage(page: Page) {
  await hermetic(page);
  restTrackers.set(page, trackRest(page));
}

/** Espera nao haver gravacao /rest/v1 em voo por `quietMs`. */
export async function settle(page: Page, quietMs = 300) {
  const inflight = restTrackers.get(page);
  if (!inflight) return;
  let quietSince = Date.now();
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (inflight.size > 0) quietSince = Date.now();
    else if (Date.now() - quietSince >= quietMs) return;
    await page.waitForTimeout(50);
  }
  throw new Error(`settle: ${inflight.size} requisicoes /rest/v1 ainda em voo`);
}

/** Espera o shell privado com os dados carregados (spinner de auth some e o <main> aparece). */
export async function waitReady(page: Page) {
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 15_000 });
  await expect(page.getByRole('status', { name: 'Carregando' })).toHaveCount(0);
}

/** F5: espera as gravacoes, recarrega e espera o app pronto de novo. */
export async function reload(page: Page) {
  await settle(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitReady(page);
}

/** Navega para uma rota do HashRouter (carrega a home primeiro, se a pagina ainda nao abriu o app). */
export async function go(page: Page, route: string) {
  if (!page.url().startsWith('http')) {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitReady(page);
  }
  if (route === '/' && /#\/?$/.test(page.url())) return;
  await page.goto(`/#${route}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#root > *').first().waitFor({ state: 'attached' });
}

export const test = base.extend<{ errors: string[]; db: Db; user: RealUser; app: Page; clockAt: string | undefined }>({
  /** Data/hora fixa do navegador (o relogio continua andando). Use datas passadas: a sessao injetada expira em 1 h reais. */
  clockAt: [undefined, { option: true }],
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      if (/Failed to load resource|net::ERR_/i.test(text)) return;
      errors.push(`console.error: ${text}`);
    });
    await use(errors);
  },
  page: async ({ page }, use) => {
    await preparePage(page);
    await use(page);
  },
  db: async ({}, use) => {
    await use(new Db(adminClient()));
  },
  user: async ({}, use, testInfo) => {
    const u = await createUser(testInfo.project.name.slice(0, 1));
    await use(u);
    if (!process.env.E2E_KEEP_USERS) await deleteUser(u.id);
  },
  app: async ({ page, user, clockAt }, use) => {
    if (clockAt) await page.clock.install({ time: new Date(clockAt) });
    await injectSession(page, user.session);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitReady(page);
    await use(page);
  },
});

export { expect };
