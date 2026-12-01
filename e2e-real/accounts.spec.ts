import { test, expect, go, reload } from './fixtures';
import {
  accountLink, balanceRegion, createAccount, createTransaction, expectAccountBalance, openAccountEdit,
} from './helpers';

test.describe('Contas (modo real)', () => {
  test('criar conta com saldo inicial persiste apos F5 e no banco', async ({ app: page, user, db }) => {
    await createAccount(page, 'Nubank Real', '2500', 'Poupança');
    await expect(accountLink(page, 'Nubank Real')).toContainText('2.500,00');
    await reload(page);
    await expectAccountBalance(page, 'Nubank Real', '2.500,00');
    await expect(accountLink(page, 'Nubank Real')).toContainText('Poupança');
    const row = await db.account(user.id, 'Nubank Real');
    expect(row).toMatchObject({ type: 'SAVINGS', user_id: user.id });
    expect(Number(row!.balance)).toBe(2500);
  });

  test('editar nome e ajustar saldo: gera "Ajuste de saldo" (adj) e persiste', async ({ app: page, user, db }) => {
    await createAccount(page, 'Editar Real', '100');
    await openAccountEdit(page, 'Editar Real');
    await page.getByLabel('Nome da conta').fill('Editada Real');
    await page.getByLabel(/Saldo/).fill('350.25');
    await page.getByRole('button', { name: /Salvar/ }).click();
    await expectAccountBalance(page, 'Editada Real', '350,25');
    await reload(page);
    await expectAccountBalance(page, 'Editada Real', '350,25');
    await expect(page.getByRole('link', { name: /Editar Real/ })).toHaveCount(0);

    const acc = await db.account(user.id, 'Editada Real');
    expect(Number(acc!.balance)).toBe(350.25);
    const adj = (await db.txs(user.id)).filter((t) => t.category_id === 'adj');
    expect(adj).toHaveLength(1);
    expect(adj[0]).toMatchObject({ type: 'INCOME', status: 'COMPLETED', account_id: acc!.id });
    expect(Number(adj[0].amount)).toBe(250.25);
  });

  // BUG-R3: excluir conta apaga os lancamentos so na memoria; no banco eles ficam e voltam apos F5
  test('excluir conta apaga os lancamentos dela (tambem apos F5)', async ({ app: page, user, db }) => {
    test.fail(true, 'BUG-R3: lancamentos da conta excluida continuam no banco e reaparecem apos F5');
    await createAccount(page, 'Fica Real', '1000');
    await createAccount(page, 'Some Real', '500');
    await createTransaction(page, { amount: '80', description: 'Gasto da conta excluida', from: 'Some Real' });
    await openAccountEdit(page, 'Some Real');
    await page.getByRole('button', { name: /Excluir conta/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^Excluir/ }).click();
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Gasto da conta excluida/ })).toHaveCount(0);

    await reload(page);
    await go(page, '/accounts');
    await expect(accountLink(page, 'Some Real')).toHaveCount(0);
    expect(await db.account(user.id, 'Some Real')).toBeUndefined();
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Gasto da conta excluida/ })).toHaveCount(0);
    expect(await db.txs(user.id, 'Gasto da conta excluida')).toHaveLength(0);
  });

  test('totais: /accounts (patrimonio) x dashboard (disponivel hoje) apos F5', async ({ app: page, user, db }) => {
    await createAccount(page, 'Corrente Real', '1200');
    await createAccount(page, 'Invest Real', '3000', 'Investimento');
    await createTransaction(page, { amount: '200', description: 'Compra totais', from: 'Corrente Real' });
    await reload(page);
    await go(page, '/accounts');
    // patrimonio = todas as contas: 1000 + 3000
    await expect(page.getByText(/Patrimônio total em contas/).locator('..')).toContainText('4.000,00');
    await go(page, '/');
    // disponivel hoje = so corrente e dinheiro
    await expect(balanceRegion(page)).toContainText(/Disponível hoje:\s*R\$\s*1\.000,00/);
    const sum = (await db.rows('accounts', user.id)).reduce((s, a) => s + Number(a.balance), 0);
    expect(sum).toBe(4000);
  });
});
