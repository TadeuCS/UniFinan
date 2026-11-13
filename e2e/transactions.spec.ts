import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createTransaction } from './helpers';

test.describe('Extrato (lista de transacoes)', () => {
  test('carrega vazio sem erros', async ({ page, errors }) => {
    await go(page, '/transactions');
    await expect(page.getByRole('heading', { name: 'Extrato Completo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nenhuma transação ainda' })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Buscar transações' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filtrar transações' })).toBeVisible();
    await auditA11y(page, 'transactions');
    await auditTouchTargets(page, 'transactions');
    expect(errors).toEqual([]);
  });

  test('estado vazio leva a nova transacao', async ({ page }) => {
    await go(page, '/transactions');
    await page.getByRole('button', { name: 'Nova transação' }).click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
  });

  test.describe('com dados', () => {
    test.beforeEach(async ({ page }) => {
      await createAccount(page, 'Conta Extrato', '1000');
      await createTransaction(page, { amount: '50', description: 'Padaria E2E', category: 'Alimentação' });
      await createTransaction(page, { amount: '30', description: 'Uber E2E', category: 'Transporte' });
      await createTransaction(page, { type: 'Receita', amount: '900', description: 'Freela E2E', category: 'Salário' });
      await go(page, '/transactions');
    });

    const row = (page: import('@playwright/test').Page, text: string) => page.getByRole('button', { name: new RegExp(text) });

    test('lista agrupada por dia com totais do mes', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /^Hoje/ })).toBeVisible();
      for (const d of ['Padaria E2E', 'Uber E2E', 'Freela E2E']) await expect(row(page, d)).toBeVisible();
      await expect(page.getByText('Entradas no mês').locator('..')).toContainText('900,00');
      await expect(page.getByText('Saídas no mês').locator('..')).toContainText('80,00');
    });

    test('linha da transacao e um botao acessivel por teclado', async ({ page }) => {
      const r = row(page, 'Padaria E2E');
      await r.focus();
      await expect(r).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#\/edit-transaction\/.+/);
    });

    test('busca filtra por descricao', async ({ page }) => {
      const box = page.getByRole('searchbox', { name: 'Buscar transações' });
      await box.fill('uber');
      await expect(row(page, 'Uber E2E')).toBeVisible();
      await expect(row(page, 'Padaria E2E')).toHaveCount(0);
      await box.fill('zzz');
      await expect(row(page, 'Uber E2E')).toHaveCount(0);
    });

    test('filtros rapidos: Entradas, Saidas, Todas', async ({ page }) => {
      const group = page.getByRole('group', { name: 'Tipo de transação' });
      await group.getByRole('button', { name: 'Entradas' }).click();
      await expect(row(page, 'Freela E2E')).toBeVisible();
      await expect(row(page, 'Uber E2E')).toHaveCount(0);
      await group.getByRole('button', { name: 'Saídas' }).click();
      await expect(row(page, 'Uber E2E')).toBeVisible();
      await expect(row(page, 'Freela E2E')).toHaveCount(0);
      await group.getByRole('button', { name: 'Todas' }).click();
      await expect(row(page, 'Freela E2E')).toBeVisible();
    });

    test('modal de filtros: abre como dialogo, filtra por valor minimo e fecha com Esc', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.getByLabel(/Mín/i).fill('100');
      await dialog.getByRole('button', { name: /Aplicar/ }).click();
      await expect(row(page, 'Freela E2E')).toBeVisible();
      await expect(row(page, 'Uber E2E')).toHaveCount(0);
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    test('periodo De/Ate sem resultado mostra mensagem do periodo e "Limpar periodo"', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('De', { exact: true }).fill('2001-01-01');
      await dialog.getByLabel('Até', { exact: true }).fill('2001-01-31');
      await dialog.getByRole('button', { name: /Aplicar/ }).click();
      await expect(page.getByRole('heading', { name: 'Nenhuma transação encontrada' })).toBeVisible();
      await expect(page.getByText(/Nada no período De\/Até/)).toBeVisible();
      await expect(page.getByText(/Navegue pelos meses/)).toHaveCount(0);
      await page.getByRole('button', { name: 'Limpar período' }).click();
      await expect(row(page, 'Padaria E2E')).toBeVisible();
    });

    test('modal: Tab e Shift+Tab com foco no proprio dialogo (clique no texto) nao escapam', async ({ page }) => {
      await page.getByRole('button', { name: 'Filtrar transações' }).click();
      const dialog = page.getByRole('dialog');
      const inDialog = () => dialog.evaluate(el => el.contains(document.activeElement));
      for (const key of ['Shift+Tab', 'Tab']) {
        await dialog.getByRole('heading').click();
        expect(await dialog.evaluate(el => el === document.activeElement)).toBe(true);
        await page.keyboard.press(key);
        expect(await inDialog()).toBe(true);
        expect(await dialog.evaluate(el => el === document.activeElement)).toBe(false);
      }
    });

    test('clicar na transacao abre edicao com os dados', async ({ page }) => {
      await row(page, 'Padaria E2E').click();
      await expect(page).toHaveURL(/#\/edit-transaction\/.+/);
      await expect(page.getByLabel('Descrição')).toHaveValue('Padaria E2E');
    });
  });
});
