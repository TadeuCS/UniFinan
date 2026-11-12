import { expect, go } from './fixtures';
import type { Locator, Page } from '@playwright/test';

/** Semeia o estado do app (localStorage `finance_app_state_v4`) antes do primeiro load do teste. */
export async function seedState(page: Page, partial: Record<string, unknown>) {
  await page.addInitScript((data) => {
    if (sessionStorage.getItem('__e2e_seeded')) return;
    sessionStorage.setItem('__e2e_seeded', '1');
    const KEY = 'finance_app_state_v4';
    localStorage.setItem(KEY, JSON.stringify(data));
    // No dev server o React.StrictMode monta o AppProvider 2x e o efeito de persistencia grava o estado
    // inicial por cima do seed antes da 2a leitura (BUG-25). Ignora gravacoes dessa chave nos 2s iniciais.
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k === KEY && performance.now() < 2000) return;
      return orig.call(this, k, v);
    };
  }, partial);
}

/** Persistencia em localStorage so e confiavel no build de producao (ver BUG-25). */
export const persistenceFixme = (test: { fixme: (cond: boolean, desc: string) => void }) =>
  test.fixme(
    !process.env.E2E_BUILD,
    'BUG-25: no dev server (StrictMode) o estado do modo demo e sobrescrito no reload. Rode com E2E_BUILD=1 (build de producao) para validar',
  );

/** Cria uma conta pela UI (/new-account). Termina no dashboard. */
export async function createAccount(page: Page, name: string, balance: string, typeButton?: RegExp) {
  await go(page, '/new-account');
  if (typeButton) await page.getByRole('button', { name: typeButton }).click();
  await page.getByPlaceholder(/Ex: Nubank Salário/).fill(name);
  await page.getByRole('spinbutton').fill(balance);
  await page.getByRole('button', { name: 'Cadastrar Conta' }).click();
  await expect(page).toHaveURL(/#\/$/);
}

/** Cria uma transacao pela UI (/new-transaction). Requer ao menos uma conta. Termina no dashboard. */
export async function createTransaction(
  page: Page,
  opts: { type?: 'Despesa' | 'Receita'; amount: string; description: string; category?: string },
) {
  await go(page, '/new-transaction');
  if (opts.type === 'Receita') await page.getByRole('button', { name: 'Receita', exact: true }).click();
  await page.getByRole('spinbutton').fill(opts.amount);
  await page.getByPlaceholder(/Ex: (Mercado|Salário)/).fill(opts.description);
  if (opts.category) await page.getByRole('button', { name: new RegExp(opts.category) }).first().click();
  await page.getByRole('button', { name: /^Confirmar (Despesa|Receita)$/ }).click();
  await expect(page).toHaveURL(/#\/$/);
}

/** Texto do saldo principal do dashboard (heading nivel 2 com R$). */
export async function dashboardBalanceText(page: Page) {
  return (await page.getByRole('heading', { level: 2 }).filter({ hasText: /R\$/ }).first().innerText()).trim();
}

/** Seleciona a opcao de um <select> cujo texto contem `text`. */
export async function selectByText(select: Locator, text: string) {
  const value = await select.locator('option', { hasText: text }).first().getAttribute('value');
  await select.selectOption({ value: value ?? '' });
}
