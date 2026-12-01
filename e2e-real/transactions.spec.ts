import { test, expect, go, reload } from './fixtures';
import {
  balanceRegion, createAccount, createTransaction, createTransfer, deleteOpenTransaction, expectAccountBalance,
  fillAndSubmitTransaction, openTransaction,
} from './helpers';

test.describe('Transacoes (modo real)', () => {
  test('despesa e receita efetivadas alteram o saldo e persistem apos F5', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Tx', '1000');
    await createTransaction(page, { amount: '120.50', description: 'Mercado Real' });
    await createTransaction(page, { type: 'Receita', amount: '300', description: 'Freela Real' });
    await expect(balanceRegion(page)).toContainText('R$ 1.179,50');
    await reload(page);
    await expect(balanceRegion(page)).toContainText('R$ 1.179,50');
    await expectAccountBalance(page, 'Conta Tx', '1.179,50');
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Mercado Real/ })).toContainText('120,50');
    await expect(page.getByRole('button', { name: /Freela Real/ })).toContainText('300,00');

    expect(await db.balance(user.id, 'Conta Tx')).toBe(1179.5);
    const txs = await db.txs(user.id);
    expect(txs).toHaveLength(2);
    expect(txs.find((t) => t.description === 'Mercado Real')).toMatchObject({ type: 'EXPENSE', status: 'COMPLETED', category_id: 'c1' });
    expect(txs.find((t) => t.description === 'Freela Real')).toMatchObject({ type: 'INCOME', status: 'COMPLETED' });
  });

  test('pendente nao altera o saldo; efetivar depois altera e persiste', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Pend', '500');
    await go(page, '/new-transaction');
    await page.getByRole('switch', { name: 'Já paguei' }).click();
    await expect(page.getByRole('switch', { name: 'Pendente' })).toBeVisible();
    await fillAndSubmitTransaction(page, { amount: '200', description: 'Conta de luz' });
    await expect(page).toHaveURL(/#\/$/);
    await reload(page);
    await expectAccountBalance(page, 'Conta Pend', '500,00');
    expect((await db.txs(user.id, 'Conta de luz'))[0].status).toBe('PENDING');
    expect(await db.balance(user.id, 'Conta Pend')).toBe(500);

    await openTransaction(page, /Conta de luz/);
    await page.getByRole('switch', { name: 'Pendente' }).click();
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expectAccountBalance(page, 'Conta Pend', '300,00');
    await reload(page);
    await expectAccountBalance(page, 'Conta Pend', '300,00');
    expect((await db.txs(user.id, 'Conta de luz'))[0].status).toBe('COMPLETED');
    expect(await db.balance(user.id, 'Conta Pend')).toBe(300);
  });

  test('editar valor recalcula o saldo e persiste', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Edit', '1000');
    await createTransaction(page, { amount: '100', description: 'Antes Real' });
    await openTransaction(page, /Antes Real/);
    await page.getByLabel('Descrição').fill('Depois Real');
    await page.getByLabel('Valor').fill('250');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await reload(page);
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Depois Real/ })).toContainText('250,00');
    await expect(page.getByRole('button', { name: /Antes Real/ })).toHaveCount(0);
    await expectAccountBalance(page, 'Conta Edit', '750,00');
    const [tx] = await db.txs(user.id);
    expect(tx).toMatchObject({ description: 'Depois Real' });
    expect(Number(tx.amount)).toBe(250);
    expect(await db.balance(user.id, 'Conta Edit')).toBe(750);
  });

  test('excluir reverte o saldo e some do banco', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Del', '1000');
    await createTransaction(page, { amount: '100', description: 'Excluir Real' });
    await openTransaction(page, /Excluir Real/);
    await deleteOpenTransaction(page);
    await reload(page);
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Excluir Real/ })).toHaveCount(0);
    await expectAccountBalance(page, 'Conta Del', '1.000,00');
    expect(await db.txs(user.id)).toHaveLength(0);
    expect(await db.balance(user.id, 'Conta Del')).toBe(1000);
  });

  test('parcelado: N lancamentos com centavos exatos; "Toda a serie" apos F5 apaga tudo', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Parc', '1000');
    await go(page, '/new-transaction');
    await page.getByRole('switch', { name: 'Repetir lançamento' }).click();
    await page.getByRole('button', { name: 'Mais uma parcela' }).click(); // 3 parcelas
    await expect(page.getByText('3 parcelas', { exact: true })).toBeVisible();
    await fillAndSubmitTransaction(page, { amount: '100', description: 'Sofa Real' });
    await expect(page).toHaveURL(/#\/$/);
    await reload(page);

    const rows = (await db.txs(user.id, 'Sofa Real')).sort((a, b) => a.installment_current - b.installment_current);
    expect(rows.map((t) => Number(t.amount))).toEqual([33.34, 33.33, 33.33]);
    expect(rows.map((t) => t.description)).toEqual(['Sofa Real (1/3)', 'Sofa Real (2/3)', 'Sofa Real (3/3)']);
    expect(rows.map((t) => t.status)).toEqual(['COMPLETED', 'PENDING', 'PENDING']);
    expect(new Set(rows.map((t) => t.parent_transaction_id)).size).toBe(1);
    expect(rows[0].parent_transaction_id).toBe(rows[0].id);
    await expectAccountBalance(page, 'Conta Parc', '966,66');

    await openTransaction(page, /Sofa Real \(1\/3\)/);
    await deleteOpenTransaction(page, /Toda a série \(3 lançamentos\)/);
    await reload(page);
    expect(await db.txs(user.id, 'Sofa Real')).toHaveLength(0);
    await expectAccountBalance(page, 'Conta Parc', '1.000,00');
    expect(await db.balance(user.id, 'Conta Parc')).toBe(1000);
  });

  test('fixo mensal: 12 ocorrencias, sem duplicar apos F5', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Fixo', '1000');
    await go(page, '/new-transaction');
    await page.getByRole('switch', { name: 'Repetir lançamento' }).click();
    await page.getByRole('button', { name: 'Fixo', exact: true }).click();
    await fillAndSubmitTransaction(page, { amount: '50', description: 'Academia Real' });
    await expect(page).toHaveURL(/#\/$/);
    await reload(page);
    await reload(page);
    const rows = (await db.txs(user.id, 'Academia Real')).sort((a, b) => a.date.localeCompare(b.date));
    expect(rows).toHaveLength(12);
    expect(new Set(rows.map((t) => t.date.slice(0, 7))).size).toBe(12);
    expect(rows.filter((t) => t.status === 'PENDING')).toHaveLength(11);
    expect(rows.every((t) => t.is_recurring === true && t.frequency === 'MONTHLY')).toBe(true);
    await expectAccountBalance(page, 'Conta Fixo', '950,00');
  });

  test('transferencia: origem e destino persistem e nao conta como despesa', async ({ app: page, user, db }) => {
    await createAccount(page, 'Origem Real', '1000');
    await createAccount(page, 'Destino Real', '0');
    await createTransfer(page, 'Origem Real', 'Destino Real', '200', 'Reserva');
    await reload(page);
    await expectAccountBalance(page, 'Origem Real', '800,00');
    await expectAccountBalance(page, 'Destino Real', '200,00');
    await expect(page.getByText(/Patrimônio total em contas/).locator('..')).toContainText('1.000,00');
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Reserva/ })).toContainText(/Origem Real\s*→\s*Destino Real/);

    const [tx] = await db.txs(user.id);
    const from = await db.account(user.id, 'Origem Real');
    const to = await db.account(user.id, 'Destino Real');
    expect(tx).toMatchObject({ type: 'TRANSFER', account_id: from!.id, to_account_id: to!.id, status: 'COMPLETED' });
    expect(Number(from!.balance)).toBe(800);
    expect(Number(to!.balance)).toBe(200);
  });
});
