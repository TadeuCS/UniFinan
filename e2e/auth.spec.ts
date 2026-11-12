import { test, expect, go, goDeep, auditA11y } from './fixtures';
import { createAccount } from './helpers';

/**
 * Login so e testavel no modo demo (sem backend). Como o webServer usa VITE_SKIP_LOGIN=true, a tela de
 * login so aparece depois de "Sair da Conta". O fluxo real (Supabase/Google/magic link) NAO e coberto:
 * exige backend e chaves.
 */
async function logout(page: import('@playwright/test').Page) {
  await go(page, '/settings');
  await page.getByRole('main').getByRole('button', { name: /Sair da Conta/ }).click();
  await expect(page).toHaveURL(/#\/login$/);
}

test.describe('Autenticacao (modo demo)', () => {
  test('com SKIP_LOGIN, /login redireciona para a home', async ({ page }) => {
    await go(page, '/login');
    await expect(page).toHaveURL(/#\/$/);
  });

  test('sair da conta leva a tela de login', async ({ page, errors }) => {
    await logout(page);
    await expect(page.getByRole('heading', { name: 'UniFinan', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
    await auditA11y(page, 'login');
    expect(errors).toEqual([]);
  });

  test('rotas privadas redirecionam para /login sem sessao', async ({ page }) => {
    await logout(page);
    await go(page, '/transactions');
    await expect(page).toHaveURL(/#\/login$/);
  });

  test('fluxo demo: e-mail -> nome -> entra na home', async ({ page }) => {
    await logout(page);
    await page.getByRole('button', { name: 'Entrar com Google' }).click();
    await page.getByRole('textbox', { name: /Email/ }).fill('tester@example.com');
    await page.getByRole('button', { name: 'Avançar' }).click();
    await page.getByRole('textbox', { name: /Nome/ }).fill('Tester E2E');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByText('Tester E2E').first()).toBeVisible();
  });

  test('sair da conta nao apaga os dados financeiros do usuario', async ({ page }) => {
    await createAccount(page, 'Conta Logout', '100');
    await logout(page);
    await page.getByRole('button', { name: 'Entrar com Google' }).click();
    await page.getByRole('textbox', { name: /Email/ }).fill('tester@example.com');
    await page.getByRole('button', { name: 'Avançar' }).click();
    await page.getByRole('textbox', { name: /Nome/ }).fill('Tester E2E');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await go(page, '/accounts');
    await expect(page.getByText('Conta Logout'), 'BUG-21: logout no modo demo grava EMPTY_STATE e apaga contas/transacoes').toBeVisible();
  });

  test('recarregar a pagina em uma rota privada mantem a rota', async ({ page }) => {
    await go(page, '/transactions');
    await goDeep(page, '/transactions');
    await expect(page, 'BUG-12: carga direta em rota privada e redirecionada para a home').toHaveURL(/#\/transactions$/);
  });
});
