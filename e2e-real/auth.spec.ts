import { randomUUID } from 'node:crypto';
import { test, expect, go, reload, waitReady, adminClient, AUTH_STORAGE_KEY, SB, deleteUser } from './fixtures';
import { createAccount } from './helpers';

/** Busca no Mailpit o link de acesso mais recente enviado para `email`. */
async function magicLinkFor(email: string): Promise<string> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const res = await fetch(`${SB.mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = (await res.json()) as { messages?: { ID: string }[] };
    if (messages.length) {
      const msg = (await (await fetch(`${SB.mailpitUrl}/api/v1/message/${messages[0].ID}`)).json()) as { HTML: string };
      const href = msg.HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1];
      if (href) return href.replace(/&amp;/g, '&');
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Mailpit: nenhum link para ${email}`);
}

test.describe('Autenticacao (modo real)', () => {
  test('login por link magico de ponta a ponta: e-mail -> Mailpit -> link -> dashboard', async ({ page, baseURL }) => {
    const email = `e2e-magic-${randomUUID().slice(0, 8)}@example.com`;
    await page.goto('/#/login');
    await page.getByRole('button', { name: 'Entrar com e-mail' }).click();
    await page.getByLabel('E-mail').fill(email);
    const alert = page.waitForEvent('dialog');
    await page.getByRole('button', { name: 'Enviar link' }).click();
    const dialog = await alert;
    expect(dialog.message()).toContain('Link mágico enviado');
    await dialog.accept();

    // O GoTrue responde 303 para o redirect permitido (site_url 5199 enquanto o stack nao reinicia com a
    // porta 5299 em additional_redirect_urls). Seguimos o redirect no Node e abrimos o destino na porta de teste.
    const link = await magicLinkFor(email);
    const res = await fetch(link, { redirect: 'manual' });
    const location = res.headers.get('location') || '';
    expect(location, 'GoTrue deve redirecionar com os tokens no hash').toContain('access_token=');
    const target = new URL(location);
    // o link e aberto como carga nova (outra aba/janela), nao como troca de hash na aba do /login
    await page.goto('about:blank');
    await page.goto(`${baseURL}/${target.hash}`);
    await waitReady(page);
    // o supabase-js limpa os tokens do hash; fica na home
    await expect(page).toHaveURL(/#\/?$/);
    await expect(page.getByRole('region', { name: 'Saldo do mês' })).toBeVisible();
    expect(await page.evaluate((k) => !!localStorage.getItem(k), AUTH_STORAGE_KEY)).toBe(true);

    const { data } = await adminClient().auth.admin.listUsers({ perPage: 1000 });
    const created = data.users.find((u) => u.email === email);
    expect(created?.email_confirmed_at).toBeTruthy();
    if (created) await deleteUser(created.id);
  });

  test('rota privada sem sessao vai para /login', async ({ page }) => {
    await page.goto('/#/transactions');
    await expect(page).toHaveURL(/#\/login/);
    await expect(page.getByRole('button', { name: 'Entrar com e-mail' })).toBeVisible();
  });

  test('sessao mantem a rota no F5 (deep link)', async ({ app: page }) => {
    await go(page, '/transactions');
    await reload(page);
    await expect(page).toHaveURL(/#\/transactions$/);
    await page.goto('/#/accounts');
    await reload(page);
    await expect(page).toHaveURL(/#\/accounts$/);
  });

  test('logout encerra a sessao, limpa os dados da tela e sobrevive ao F5', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Logout', '100');
    await go(page, '/settings');
    await page.getByRole('button', { name: 'Sair da conta' }).first().click();
    await page.getByRole('dialog', { name: 'Sair da conta?' }).getByRole('button', { name: /^Sair/ }).click();
    await expect(page).toHaveURL(/#\/login/);
    expect(await page.evaluate((k) => localStorage.getItem(k), AUTH_STORAGE_KEY)).toBeNull();
    await page.reload();
    await expect(page).toHaveURL(/#\/login/);
    await page.goto('/#/accounts');
    await expect(page).toHaveURL(/#\/login/);
    await expect(page.getByText('Conta Logout')).toHaveCount(0);
    // os dados continuam no banco (logout nao apaga nada)
    expect(await db.account(user.id, 'Conta Logout')).toBeTruthy();
  });
});
