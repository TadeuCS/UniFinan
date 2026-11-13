import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import {
  balanceRegion,
  createAccount,
  createCard,
  createTransaction,
  fillAndSubmitTransaction,
  persistenceFixme,
  readState,
} from './helpers';

test.describe('Formulario de transacao', () => {
  test('carrega com campos principais e sem erros', async ({ page, errors }) => {
    await go(page, '/new-transaction');
    await expect(page.getByRole('heading', { name: 'Nova transação' })).toBeVisible();
    for (const n of ['Despesa', 'Receita', 'Transferência']) await expect(page.getByRole('button', { name: n, exact: true })).toBeVisible();
    await expect(page.getByLabel('Valor')).toBeVisible();
    await expect(page.getByLabel('Descrição')).toBeVisible();
    await expect(page.getByLabel('Data')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Alimentação' })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Repetir lançamento' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Salvar despesa' })).toBeVisible();
    await auditA11y(page, 'transaction-form');
    await auditTouchTargets(page, 'transaction-form');
    expect(errors).toEqual([]);
  });

  test('alternar tipo muda o botao de salvar', async ({ page }) => {
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Receita', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Salvar receita' })).toBeVisible();
    await page.getByRole('button', { name: 'Transferência' }).click();
    await expect(page.getByRole('button', { name: 'Salvar transferência' })).toBeVisible();
    await page.getByRole('button', { name: 'Despesa', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Salvar despesa' })).toBeVisible();
  });

  test('campos tem label associada', async ({ page }) => {
    await go(page, '/new-transaction');
    for (const l of ['Valor', 'Descrição', 'Data', 'Conta ou cartão']) await expect(page.getByLabel(l)).toBeVisible();
  });

  test('sem valor nao salva e mostra erro', async ({ page }) => {
    await createAccount(page, 'Conta A', '100');
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Salvar despesa' }).click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
    await expect(page.getByText('Informe um valor maior que zero.')).toBeVisible();
  });

  test('sem conta cadastrada orienta a criar conta', async ({ page }) => {
    await go(page, '/new-transaction');
    await expect(page.getByText('Você ainda não tem nenhuma conta.')).toBeVisible();
    await page.getByLabel('Valor').fill('10');
    await page.getByRole('button', { name: 'Salvar despesa' }).click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL(/#\/new-account$/);
  });

  test('criar despesa: aparece no extrato e reduz o saldo', async ({ page }) => {
    await createAccount(page, 'Conta B', '500');
    await createTransaction(page, { amount: '120.50', description: 'Despesa E2E', category: 'Alimentação' });
    await expect(balanceRegion(page)).toContainText('R$ 379,50');
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Despesa E2E/ })).toContainText('120,50');
  });

  test('criar receita: aparece no extrato e aumenta o saldo', async ({ page }) => {
    await createAccount(page, 'Conta C', '500');
    await createTransaction(page, { type: 'Receita', amount: '300', description: 'Receita E2E', category: 'Salário' });
    await expect(balanceRegion(page)).toContainText('R$ 800,00');
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Receita E2E/ })).toContainText('300,00');
  });

  test('transacao e persistida apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Conta D', '500');
    await createTransaction(page, { amount: '10', description: 'Persistente E2E' });
    await page.reload();
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Persistente E2E/ })).toBeVisible();
  });

  test('editar transacao atualiza descricao e recalcula o saldo', async ({ page }) => {
    await createAccount(page, 'Conta E', '1000');
    await createTransaction(page, { amount: '100', description: 'Antes E2E' });
    await go(page, '/transactions');
    await page.getByRole('button', { name: /Antes E2E/ }).click();
    await expect(page).toHaveURL(/#\/edit-transaction\//);
    await expect(page.getByLabel('Descrição')).toHaveValue('Antes E2E');
    await page.getByLabel('Descrição').fill('Depois E2E');
    await page.getByLabel('Valor').fill('250');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Depois E2E/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Antes E2E/ })).toHaveCount(0);
    await go(page, '/');
    await expect(balanceRegion(page)).toContainText('R$ 750,00');
  });

  test('excluir transacao: dialogo de confirmacao, remove e recalcula o saldo', async ({ page }) => {
    await createAccount(page, 'Conta F', '1000');
    await createTransaction(page, { amount: '100', description: 'Excluir E2E' });
    await go(page, '/');
    await expect(balanceRegion(page)).toContainText('R$ 900,00');
    await go(page, '/transactions');
    await page.getByRole('button', { name: /Excluir E2E/ }).click();
    await page.getByRole('button', { name: 'Excluir transação' }).click();
    const dialog = page.getByRole('dialog', { name: 'Excluir transação?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Excluir transação' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Excluir E2E/ })).toHaveCount(0);
    await go(page, '/');
    await expect(balanceRegion(page)).toContainText('R$ 1.000,00');
  });

  test('data padrao e o dia local (nao o dia UTC)', async ({ page }) => {
    // 23:30 em Sao Paulo (UTC-3) = 02:30 UTC do dia seguinte
    await page.clock.install({ time: new Date('2026-11-11T23:30:00-03:00') });
    await go(page, '/new-transaction');
    await expect(page.getByLabel('Data')).toHaveValue('2026-11-11');
  });

  test('transacao criada para o dia X aparece com a data X no extrato', async ({ page }) => {
    // relogio fixo: o extrato abre no mes corrente, entao a data do teste nao pode depender de "hoje"
    await page.clock.install({ time: new Date('2026-11-15T12:00:00-03:00') });
    await createAccount(page, 'Conta G', '100');
    await go(page, '/new-transaction');
    await fillAndSubmitTransaction(page, { amount: '5', description: 'Data E2E', date: '2026-11-03' });
    await go(page, '/transactions');
    await expect(page.getByRole('heading', { name: /3 de nov/ }), 'a transacao deve cair no grupo do dia 3').toBeVisible();
  });

  test('categoria rapida: criar nova categoria pelo formulario', async ({ page }) => {
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Nova', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Nova categoria' });
    await dialog.getByLabel('Nome da categoria').fill('Pets E2E');
    await dialog.getByRole('button', { name: /Criar|Salvar/ }).click();
    await expect(page.getByRole('button', { name: 'Pets E2E' })).toBeVisible();
  });

  test.describe('regressao: parcelado, recorrente, transferencia, cartao', () => {
    test('parcelado gera N lancamentos, valor dividido, futuros pendentes', async ({ page }) => {
      await createAccount(page, 'Conta Parc', '1000');
      await go(page, '/new-transaction');
      await page.getByRole('switch', { name: 'Repetir lançamento' }).click();
      await page.getByRole('button', { name: 'Mais uma parcela' }).click(); // 3 parcelas
      await expect(page.getByText('3 parcelas', { exact: true })).toBeVisible();
      await fillAndSubmitTransaction(page, { amount: '300', description: 'Parcelado E2E' });
      await expect(page).toHaveURL(/#\/$/);
      const st = await readState(page);
      const items = st.transactions.filter((t: { description: string }) => t.description.includes('Parcelado E2E'));
      expect(items).toHaveLength(3);
      for (const t of items) expect(t.amount).toBeCloseTo(100, 2);
      expect(items.filter((t: { status: string }) => t.status === 'PENDING')).toHaveLength(2);
      await expect(balanceRegion(page)).toContainText('R$ 900,00');
    });

    test('lancamento fixo (mensal) cria lancamentos futuros', async ({ page }) => {
      await createAccount(page, 'Conta Fixo', '1000');
      await go(page, '/new-transaction');
      await page.getByRole('switch', { name: 'Repetir lançamento' }).click();
      await page.getByRole('button', { name: 'Fixo', exact: true }).click();
      await fillAndSubmitTransaction(page, { amount: '50', description: 'Fixo E2E' });
      const st = await readState(page);
      const items = st.transactions
        .filter((t: { description: string }) => t.description.includes('Fixo E2E'))
        .sort((a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date));
      expect(items.length).toBeGreaterThan(1);
      const dates = items.map((t: { date: string }) => t.date);
      expect(new Set(dates).size).toBe(dates.length);
      for (const t of items.slice(1)) {
        expect(t.date > items[0].date).toBe(true);
        expect(t.status).toBe('PENDING');
      }
    });

    test('transferencia debita a origem e credita o destino', async ({ page }) => {
      await createAccount(page, 'Origem E2E', '1000');
      await createAccount(page, 'Destino E2E', '0');
      await go(page, '/new-transaction');
      await page.getByRole('button', { name: 'Transferência' }).click();
      await page.getByLabel('Valor').fill('200');
      await expect(page.getByLabel('Conta de destino')).toBeVisible();
      await page.getByRole('button', { name: 'Salvar transferência' }).click();
      await go(page, '/accounts');
      await expect(page.getByRole('link', { name: /Origem E2E/ })).toContainText('800,00');
      await expect(page.getByRole('link', { name: /Destino E2E/ })).toContainText('200,00');
      // transferencia nao e despesa: saldo total em contas permanece
      await expect(page.getByText(/(Saldo|Patrimônio) total em contas/).locator('..')).toContainText('1.000,00');
    });

    test('compra no cartao nao reduz o saldo da conta e aparece na fatura', async ({ page }) => {
      await createAccount(page, 'Conta Cartao', '1000');
      await createCard(page, 'Cartao Compra');
      await go(page, '/new-transaction');
      await fillAndSubmitTransaction(page, { amount: '200', description: 'Compra no cartao', from: 'Cartao Compra' });
      await go(page, '/');
      await expect(balanceRegion(page)).toContainText('R$ 1.000,00');
      await go(page, '/cards');
      await expect(page.getByRole('link', { name: /Cartao Compra/ })).toContainText('200,00');
    });
  });
});
