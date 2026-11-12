import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createTransaction } from './helpers';

test.describe('Extrato (lista de transacoes)', () => {
  test('carrega vazio sem erros', async ({ page, errors }) => {
    await go(page, '/transactions');
    await expect(page.getByRole('heading', { name: 'Extrato Completo' })).toBeVisible();
    await expect(page.getByText('Nenhuma transação encontrada.')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Buscar...' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filtrar transações' })).toBeVisible();
    await auditA11y(page, 'transactions');
    await auditTouchTargets(page, 'transactions');
    expect(errors).toEqual([]);
  });

  test.describe('com dados', () => {
    test.beforeEach(async ({ page }) => {
      await createAccount(page, 'Conta Extrato', '1000');
      await createTransaction(page, { amount: '50', description: 'Padaria E2E', category: 'Alimentação' });
      await createTransaction(page, { amount: '30', description: 'Uber E2E', category: 'Transporte' });
      await createTransaction(page, { type: 'Receita', amount: '900', description: 'Freela E2E', category: 'Salário' });
      await go(page, '/transactions');
    });

    test('lista todas as transacoes criadas', async ({ page }) => {
      for (const d of ['Padaria E2E', 'Uber E2E', 'Freela E2E']) await expect(page.getByText(d)).toBeVisible();
    });

    test('busca filtra por descricao', async ({ page }) => {
      await page.getByRole('textbox', { name: 'Buscar...' }).fill('uber');
      await expect(page.getByText('Uber E2E')).toBeVisible();
      await expect(page.getByText('Padaria E2E')).toHaveCount(0);
      await page.getByRole('textbox', { name: 'Buscar...' }).fill('zzz');
      await expect(page.getByText('Nenhuma transação encontrada.')).toBeVisible();
    });

    test('modal de filtros: filtra por valor minimo e limpa', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      await expect(page.getByRole('heading', { name: /Filtros/i })).toBeVisible();
      await page.getByPlaceholder('Mín').fill('100');
      await page.getByRole('button', { name: 'Aplicar' }).click();
      await expect(page.getByText('Freela E2E')).toBeVisible();
      await expect(page.getByText('Uber E2E')).toHaveCount(0);
      await page.getByRole('button', { name: 'Limpar' }).first().click();
      await expect(page.getByText('Uber E2E')).toBeVisible();
    });

    test('modal de filtros: filtra por categoria', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      await page.locator('select').nth(1).selectOption({ label: 'Transporte' });
      await page.getByRole('button', { name: 'Aplicar' }).click();
      await expect(page.getByText('Uber E2E')).toBeVisible();
      await expect(page.getByText('Padaria E2E')).toHaveCount(0);
    });

    test('modal de filtros fecha pelo botao fechar com nome acessivel', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      await expect(page.getByRole('button', { name: /fechar|close/i }), 'BUG-09: botao X dos modais sem aria-label').toBeVisible();
    });

    test('linha da transacao e acessivel por teclado (role/link)', async ({ page }) => {
      test.fixme(true, 'BUG-10: linhas do extrato sao <div onClick> sem role/tabindex');
      // BUG-10: linhas sao <div onClick> sem role/tabindex
      const row = page.getByRole('link', { name: /Padaria E2E/ }).or(page.getByRole('button', { name: /Padaria E2E/ }));
      await expect(row).toBeVisible();
    });

    test('clicar na transacao abre edicao', async ({ page }) => {
      await page.getByText('Padaria E2E').click();
      await expect(page).toHaveURL(/#\/edit-transaction\/.+/);
    });
  });
});
