import type { Page } from '@playwright/test';
import { expect, go } from './fixtures';
import { selectByText } from '../e2e/helpers';

// Passos de UI iguais aos da suite demo (mesmas telas e rotulos).
export { createAccount, createTransaction, fillAndSubmitTransaction, selectByText, balanceRegion } from '../e2e/helpers';

/** Cria um cartao pela UI com dias de fechamento/vencimento explicitos. Termina em /cards. */
export async function createCardWithDays(page: Page, name: string, closingDay: number, dueDay: number, limit = '3000') {
  await go(page, '/new-credit-card');
  await page.getByLabel('Apelido do cartão').fill(name);
  await page.getByLabel(/Limite total/).fill(limit);
  await page.getByLabel('Dia de fechamento').selectOption(String(closingDay));
  await page.getByLabel('Dia de vencimento').selectOption(String(dueDay));
  await page.getByRole('button', { name: 'Cadastrar cartão' }).click();
  await expect(page).toHaveURL(/#\/cards$/);
}

/** Link da conta na lista /accounts. */
export const accountLink = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(name) });

/** Abre /accounts e confere o saldo exibido da conta. */
export async function expectAccountBalance(page: Page, name: string, brl: string) {
  await go(page, '/accounts');
  await expect(accountLink(page, name)).toContainText(brl);
}

/** Abre a transacao (pelo extrato, com "Ver tudo" quando preciso) na tela de edicao. */
export async function openTransaction(page: Page, description: string | RegExp) {
  await go(page, '/transactions');
  const item = page.getByRole('button', { name: description }).first();
  await item.click();
  await expect(page).toHaveURL(/#\/edit-transaction\//);
}

/** Na tela de edicao da transacao: excluir com o escopo escolhido. */
export async function deleteOpenTransaction(page: Page, scope?: 'Só esta' | RegExp) {
  await page.getByRole('button', { name: 'Excluir transação' }).click();
  const dialog = page.getByRole('dialog', { name: 'Excluir transação?' });
  await expect(dialog).toBeVisible();
  if (scope) await dialog.getByLabel(scope).check();
  await dialog.getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect(dialog).toBeHidden();
}

/** Formulario de nova transferencia. */
export async function createTransfer(page: Page, from: string, to: string, amount: string, description = '') {
  await go(page, '/new-transaction');
  await page.getByRole('button', { name: 'Transferência' }).click();
  await page.getByLabel('Valor').fill(amount);
  if (description) await page.getByLabel('Descrição').fill(description);
  await selectByText(page.getByLabel('Conta de origem'), from);
  await selectByText(page.getByLabel('Conta de destino'), to);
  await page.getByRole('button', { name: 'Salvar transferência' }).click();
  await expect(page).not.toHaveURL(/new-transaction/);
}

/** Abre a edicao da conta (detalhe -> Editar). */
export async function openAccountEdit(page: Page, name: string) {
  await go(page, '/accounts');
  await accountLink(page, name).click();
  await page.getByRole('navigation', { name: 'Ações da conta' }).getByRole('button', { name: 'Editar' }).click();
}

/** Valor (em reais) de um texto como "R$ 1.234,56" / "-R$ 10,00". */
export function parseBRL(text: string): number {
  const m = text.replace(/\s/g, '').match(/(-)?R?\$?(-)?([\d.]+,\d{2})/);
  if (!m) return NaN;
  const n = parseFloat(m[3].replace(/\./g, '').replace(',', '.'));
  return m[1] || m[2] ? -n : n;
}
