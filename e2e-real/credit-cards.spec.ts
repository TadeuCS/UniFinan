import type { Page } from '@playwright/test';
import { test, expect, go, reload } from './fixtures';
import {
  createAccount, createCardWithDays, deleteOpenTransaction, expectAccountBalance, fillAndSubmitTransaction, parseBRL,
} from './helpers';

/** Abre a tela do cartao (/edit-credit-card/:id) a partir de /cards. */
async function openCard(page: Page, name: string) {
  await go(page, '/cards');
  await page.getByRole('link', { name: new RegExp(name) }).click();
  await expect(page).toHaveURL(/#\/edit-credit-card\//);
}

async function cardPurchase(page: Page, card: string, amount: string, description: string, date: string) {
  await go(page, '/new-transaction');
  await fillAndSubmitTransaction(page, { amount, description, date, from: card });
  await expect(page).toHaveURL(/#\/$/);
}

// Card "Fatura" da tela do cartao (div com aria-label, sem role).
const invoiceRegion = (page: Page) => page.locator('[aria-label="Fatura"]');

async function payInvoice(page: Page, card: string, amount: string) {
  await openCard(page, card);
  await invoiceRegion(page).getByRole('button', { name: /Pagar fatura|Lançar pagamento/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Pagar fatura' });
  await dialog.getByLabel('Valor do pagamento (R$)').fill(amount);
  await dialog.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(dialog).toBeHidden();
}


test.describe('Cartoes (modo real, relogio fixo em 15/11/2026)', () => {
  // Relogio fixo: fechamento dia 10 e vencimento dia 20 => ciclo fechado (10/10, 10/11], fatura vence 20/11.
  test.use({ clockAt: '2026-11-15T12:00:00-03:00' });

  test('criar cartao persiste dias, limite e conta pagadora', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Cartao', '2000');
    await createCardWithDays(page, 'Visa Real', 10, 20, '5000');
    await reload(page);
    await go(page, '/cards');
    await expect(page.getByRole('link', { name: /Visa Real/ })).toContainText('5.000,00');
    const [card] = await db.rows('credit_cards', user.id);
    const acc = await db.account(user.id, 'Conta Cartao');
    expect(card).toMatchObject({ name: 'Visa Real', closing_day: 10, due_day: 20, linked_account_id: acc!.id });
    expect(Number(card.limit_amount)).toBe(5000);
  });

  test('compra no cartao nao altera o saldo e entra na fatura aberta (persistente)', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Cartao', '2000');
    await createCardWithDays(page, 'Visa Real', 10, 20);
    await cardPurchase(page, 'Visa Real', '150', 'Tenis Real', '2026-11-14');
    await reload(page);
    await expectAccountBalance(page, 'Conta Cartao', '2.000,00');
    await go(page, '/cards');
    await expect(page.getByRole('link', { name: /Visa Real/ })).toContainText('150,00');
    const card = (await db.rows('credit_cards', user.id))[0];
    const [tx] = await db.txs(user.id, 'Tenis Real');
    expect(tx).toMatchObject({ credit_card_id: card.id, status: 'COMPLETED', type: 'EXPENSE' });
    expect(await db.balance(user.id, 'Conta Cartao')).toBe(2000);
    // nenhuma fatura: a compra e do ciclo aberto
    expect((await db.txs(user.id)).filter((t) => t.category_id === 'bill')).toHaveLength(0);
  });

  test('fechamento gera 1 "Fatura"; pagamento parcial, total e estorno persistem', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Cartao', '2000');
    await createCardWithDays(page, 'Visa Real', 10, 20);
    await cardPurchase(page, 'Visa Real', '300', 'Compra ciclo fechado', '2026-11-05');
    await cardPurchase(page, 'Visa Real', '150', 'Compra ciclo aberto', '2026-11-14');

    // fechamento automatico: 1 fatura de 300, pendente, vence 20/11; nao duplica com F5
    await reload(page);
    await reload(page);
    const bills = async () => (await db.txs(user.id)).filter((t) => t.category_id === 'bill');
    await expect.poll(async () => (await bills()).length).toBe(1);
    const card = (await db.rows('credit_cards', user.id))[0];
    expect((await bills())[0]).toMatchObject({ description: 'Fatura Visa Real', status: 'PENDING', invoice_card_id: card.id });
    expect(Number((await bills())[0].amount)).toBe(300);
    await openCard(page, 'Visa Real');
    await expect(invoiceRegion(page)).toContainText('Fatura a pagar');
    await expect(invoiceRegion(page)).toContainText('R$ 300,00');
    await expectAccountBalance(page, 'Conta Cartao', '2.000,00');

    // parcial: 100 => fatura fica 200 pendente
    await payInvoice(page, 'Visa Real', '100');
    await reload(page);
    await openCard(page, 'Visa Real');
    await expect(invoiceRegion(page)).toContainText('R$ 200,00');
    await expectAccountBalance(page, 'Conta Cartao', '1.900,00');
    expect((await bills())[0]).toMatchObject({ status: 'PENDING' });
    expect(Number((await bills())[0].amount)).toBe(200);
    const pays = async () => (await db.txs(user.id)).filter((t) => t.category_id === 'pay');
    expect((await pays())[0].settled_bills).toEqual([expect.objectContaining({ id: (await bills())[0].id, paid: 100, partial: true })]);

    // total: 200 => fatura quitada
    await payInvoice(page, 'Visa Real', '200');
    await reload(page);
    expect((await bills())[0].status).toBe('COMPLETED');
    await expectAccountBalance(page, 'Conta Cartao', '1.700,00');
    await openCard(page, 'Visa Real');
    await expect(invoiceRegion(page)).toContainText('Fatura aberta');

    // estorno: excluir o pagamento de 200 reabre a fatura (tambem apos F5)
    await go(page, '/transactions');
    await page.getByRole('button', { name: /Pagamento Fatura Visa Real/ }).filter({ hasText: '200,00' }).click();
    await deleteOpenTransaction(page);
    await reload(page);
    expect((await bills())[0].status).toBe('PENDING');
    expect(Number((await bills())[0].amount)).toBe(200);
    expect(await pays()).toHaveLength(1);
    await expectAccountBalance(page, 'Conta Cartao', '1.900,00');
    expect(await db.balance(user.id, 'Conta Cartao')).toBe(1900);
    await openCard(page, 'Visa Real');
    await expect(invoiceRegion(page)).toContainText('Fatura a pagar');
    await expect(invoiceRegion(page)).toContainText('R$ 200,00');
  });
});

test.describe('Cartoes: dia do fechamento (relogio fixo em 10/11/2026)', () => {
  test.use({ clockAt: '2026-11-10T12:00:00-03:00' });

  // BUG-R1: no dia do fechamento a fatura atual ja e o ciclo seguinte e compras do dia ficam fora de qualquer fatura
  test('compras feitas no dia do fechamento entram em alguma fatura', async ({ app: page, user, db }) => {
    test.fail(true, 'BUG-R1: compras do dia do fechamento somem da fatura (src/shared/utils/dateUtils.ts:24)');
    await createAccount(page, 'Conta Cartao', '2000');
    await createCardWithDays(page, 'Fecha Hoje', 10, 20);
    await cardPurchase(page, 'Fecha Hoje', '100', 'Compra manha', '2026-11-10');
    await cardPurchase(page, 'Fecha Hoje', '200', 'Compra tarde', '2026-11-10');
    await reload(page);
    // o que o usuario ve: fatura aberta (lista) + fatura fechada a pagar (tela do cartao) deve somar 300
    await go(page, '/cards');
    const open = parseBRL(await page.getByRole('link', { name: /Fecha Hoje/ }).innerText());
    const billed = (await db.txs(user.id))
      .filter((t) => t.category_id === 'bill' && t.status === 'PENDING')
      .reduce((s, t) => s + Number(t.amount), 0);
    expect(open + billed, `fatura atual ${open} + faturas fechadas ${billed}`).toBe(300);
  });
});
