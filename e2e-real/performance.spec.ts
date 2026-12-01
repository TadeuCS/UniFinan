import { randomUUID } from 'node:crypto';
import { test, expect, injectSession, waitReady } from './fixtures';

const LIMIT_MS = 3_000;

test.describe('Performance (local)', () => {
  test('dashboard pronto em < 3 s apos login e apos F5 (com 1 conta e 120 lancamentos)', async ({ page, user, db }) => {
    // massa via service role: 1 conta + 120 lancamentos em 12 meses
    const accountId = randomUUID();
    await db.admin.from('accounts').insert({ id: accountId, user_id: user.id, name: 'Conta Perf', type: 'CHECKING', balance: 5000 });
    const rows = Array.from({ length: 120 }, (_, i) => ({
      id: randomUUID(), user_id: user.id, description: `Perf ${i}`, amount: 10 + i, type: i % 5 ? 'EXPENSE' : 'INCOME',
      status: 'COMPLETED', category_id: i % 5 ? 'c1' : 'c5', account_id: accountId,
      date: new Date(Date.UTC(2026, i % 12, 1 + (i % 27), 15)).toISOString(),
    }));
    const { error } = await db.admin.from('transactions').insert(rows);
    expect(error).toBeNull();

    let txFetches = 0;
    page.on('request', (r) => {
      if (r.method() === 'GET' && /\/rest\/v1\/transactions\?/.test(r.url())) txFetches++;
    });
    await injectSession(page, user.session);

    // aquecimento: no dev server a 1a carga inclui a compilacao sob demanda do Vite (ruido, nao tempo do app)
    await page.goto('/', { waitUntil: 'commit' });
    await waitReady(page);
    await expect(page.getByRole('region', { name: 'Saldo do mês' })).toBeVisible();
    txFetches = 0;

    let t0 = Date.now();
    await page.goto('/', { waitUntil: 'commit' });
    await waitReady(page);
    await expect(page.getByRole('region', { name: 'Saldo do mês' })).toBeVisible();
    const loginMs = Date.now() - t0;
    const fetchesFirst = txFetches;

    t0 = Date.now();
    await page.reload({ waitUntil: 'commit' });
    await waitReady(page);
    await expect(page.getByRole('region', { name: 'Saldo do mês' })).toBeVisible();
    const reloadMs = Date.now() - t0;

    test.info().annotations.push({
      type: 'performance',
      description: `dashboard pronto: 1o load ${loginMs} ms, F5 ${reloadMs} ms; GET /transactions por load: ${fetchesFirst} (dev/StrictMode duplica o efeito de init)`,
    });
    expect(loginMs, 'tempo ate o dashboard no 1o load').toBeLessThan(LIMIT_MS);
    expect(reloadMs, 'tempo ate o dashboard apos F5').toBeLessThan(LIMIT_MS);
  });
});
