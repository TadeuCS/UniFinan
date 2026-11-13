import { test, expect, go, auditA11y } from './fixtures';
import { createAccount, readState, seedState } from './helpers';
import type { Page } from '@playwright/test';

/**
 * Login so e testavel no modo demo (sem backend). Como o webServer usa VITE_SKIP_LOGIN=true, a tela de
 * login so aparece depois de "Sair da conta". O fluxo real (Supabase/Google/magic link) NAO e coberto:
 * exige backend e chaves.
 */
async function logout(page: Page) {
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Sair da conta' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /^Sair/ }).click();
  await expect(page).toHaveURL(/#\/login/);
}

async function demoLogin(page: Page, email = 'tester@example.com', name = 'Tester E2E') {
  await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel(/Como devemos chamar você/).fill(name);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test.describe('Autenticacao (modo demo)', () => {
  test('com SKIP_LOGIN, /login redireciona para a home', async ({ page }) => {
    await go(page, '/login');
    await expect(page).toHaveURL(/#\/$/);
  });

  test('sair da conta leva a tela de login', async ({ page, errors }) => {
    await logout(page);
    await expect(page.getByRole('heading', { name: 'UniFinan', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Entrar na demonstração' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continuar com Google' })).toBeDisabled();
    await auditA11y(page, 'login');
    expect(errors).toEqual([]);
  });

  test('rotas privadas redirecionam para /login sem sessao', async ({ page }) => {
    await logout(page);
    await go(page, '/transactions');
    await expect(page).toHaveURL(/#\/login/);
  });

  test('fluxo demo: e-mail -> nome -> entra no app', async ({ page }) => {
    await logout(page);
    await demoLogin(page);
    await expect(page).not.toHaveURL(/#\/login/);
    await expect(page.getByRole('main')).toBeVisible();
  });

  test('sair da conta nao apaga os dados financeiros do usuario', async ({ page }) => {
    await createAccount(page, 'Conta Logout', '100');
    await logout(page);
    expect((await readState(page)).accounts).toHaveLength(1);
    await demoLogin(page);
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Conta Logout/ })).toBeVisible();
  });

  test('convite valido nao mostra "Link invalido"', async ({ page }) => {
    await go(page, '/members');
    await page.getByRole('main').getByRole('button', { name: 'Convidar' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Convidada E2E');
    await dialog.getByLabel(/E-?mail/i).fill('convidada@example.com');
    await dialog.getByRole('button', { name: /Salvar|Convidar|Gerar/ }).last().click();
    await expect(page.getByRole('main').getByText('Convidada E2E').first()).toBeVisible();
    const st = await readState(page);
    const invited = st.familyMembers.find((m: { name: string }) => m.name === 'Convidada E2E');
    expect(invited?.inviteToken).toBeTruthy();
    await logout(page);
    await page.goto(`/#/login?invite=${invited.inviteToken}`);
    await expect(page.locator('body')).toContainText('Convidada E2E');
    await expect(page.locator('body')).not.toContainText(/Link inválido/i);
  });

  test('convite: carga fria do link ?invite= com o estado so no localStorage', async ({ page }) => {
    await seedState(page, {
      familyMembers: [
        { id: 'fm-e2e', name: 'Frio E2E', email: 'frio@example.com', role: 'MEMBER', inviteToken: 'tok-frio-e2e', inviteExpiresAt: new Date(Date.now() + 3_600_000).toISOString() },
      ],
    });
    await logout(page);
    await page.goto('/#/login?invite=tok-frio-e2e');
    await page.reload(); // carga fria real: o convite vem so do localStorage
    await expect(page.locator('body')).toContainText('Frio E2E');
    await expect(page.locator('body')).not.toContainText(/Link inválido/i);
  });

  test('convite com token desconhecido mostra "Link invalido"', async ({ page }) => {
    await logout(page);
    await page.goto('/#/login?invite=token-que-nao-existe');
    await expect(page.locator('body')).toContainText(/inválido|expirado/i);
  });

  test('carga direta (F5) em rota privada mantem a rota', async ({ page }) => {
    await go(page, '/transactions');
    await page.reload();
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page).toHaveURL(/#\/transactions$/);
  });
});
