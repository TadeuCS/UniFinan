import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createTransaction, dashboardBalanceText, persistenceFixme } from './helpers';

test.describe('Formulario de transacao', () => {
  test('carrega com campos principais e sem erros', async ({ page, errors }) => {
    await go(page, '/new-transaction');
    await expect(page.getByRole('button', { name: 'Despesa', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Receita', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Transf.' })).toBeVisible();
    await expect(page.getByRole('spinbutton')).toBeVisible();
    await expect(page.getByPlaceholder('Ex: Mercado, Uber...')).toBeVisible();
    await expect(page.getByRole('button', { name: /Alimentação/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar Despesa' })).toBeVisible();
    await auditA11y(page, 'transaction-form');
    await auditTouchTargets(page, 'transaction-form');
    expect(errors).toEqual([]);
  });

  test('alternar tipo muda o botao de confirmacao', async ({ page }) => {
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Receita', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Confirmar Receita' })).toBeVisible();
    await page.getByRole('button', { name: 'Despesa', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Confirmar Despesa' })).toBeVisible();
  });

  test('campos tem label associada (inputs acessiveis por label)', async ({ page }) => {
    test.fixme(true, 'BUG-04: <label> sem htmlFor/aria; campos sem nome acessivel');
    await go(page, '/new-transaction');
    // BUG-04: <label> sem htmlFor/aria — leitores de tela e getByLabel nao encontram os campos
    await expect(page.getByLabel('Descrição')).toBeVisible();
    await expect(page.getByLabel('Data')).toBeVisible();
  });

  test('nao permite confirmar sem valor', async ({ page }) => {
    await createAccount(page, 'Conta A', '100');
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Confirmar Despesa' }).click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
  });

  test('criar despesa: aparece no extrato e reduz o saldo', async ({ page }) => {
    await createAccount(page, 'Conta B', '500');
    await createTransaction(page, { amount: '120.50', description: 'Despesa E2E', category: 'Alimentação' });
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /379,50/ })).toBeVisible();
    await go(page, '/transactions');
    const row = page.getByText('Despesa E2E');
    await expect(row).toBeVisible();
    await expect(page.getByText(/-\s*R\$\s*120,50/)).toBeVisible();
  });

  test('criar receita: aparece no extrato e aumenta o saldo', async ({ page }) => {
    await createAccount(page, 'Conta C', '500');
    await createTransaction(page, { type: 'Receita', amount: '300', description: 'Receita E2E', category: 'Salário' });
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /800,00/ })).toBeVisible();
    await go(page, '/transactions');
    await expect(page.getByText('Receita E2E')).toBeVisible();
    await expect(page.getByText(/\+\s*R\$\s*300,00/)).toBeVisible();
  });

  test('transacao e persistida apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Conta D', '500');
    await createTransaction(page, { amount: '10', description: 'Persistente E2E' });
    await page.reload();
    await go(page, '/transactions');
    await expect(page.getByText('Persistente E2E')).toBeVisible();
  });

  test('editar transacao atualiza descricao e saldo', async ({ page }) => {
    await createAccount(page, 'Conta E', '1000');
    await createTransaction(page, { amount: '100', description: 'Antes E2E' });
    await go(page, '/transactions');
    await page.getByText('Antes E2E').click();
    await expect(page).toHaveURL(/#\/edit-transaction\//);
    await expect(page.getByPlaceholder('Ex: Mercado, Uber...')).toHaveValue('Antes E2E');
    await page.getByPlaceholder('Ex: Mercado, Uber...').fill('Depois E2E');
    await page.getByRole('spinbutton').fill('250');
    await page.getByRole('button', { name: /^Confirmar|Salvar/ }).click();
    await go(page, '/transactions');
    await expect(page.getByText('Depois E2E')).toBeVisible();
    await expect(page.getByText('Antes E2E')).toHaveCount(0);
    await go(page, '/');
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /750,00/ })).toBeVisible();
  });

  test('excluir transacao (deveria existir acao de excluir na edicao)', async ({ page }) => {
    test.fixme(true, 'BUG-05 (B12): nao existe excluir transacao na UI');
    await createAccount(page, 'Conta F', '1000');
    await createTransaction(page, { amount: '100', description: 'Excluir E2E' });
    await go(page, '/transactions');
    await page.getByText('Excluir E2E').click();
    const del = page.getByRole('button', { name: /Excluir|Apagar|Remover|delete/i });
    await expect(del, 'BUG-05: nao ha como excluir uma transacao na UI').toBeVisible();
    page.once('dialog', (d) => d.accept());
    await del.click();
    await go(page, '/transactions');
    await expect(page.getByText('Excluir E2E')).toHaveCount(0);
    await go(page, '/');
    expect(await dashboardBalanceText(page)).toMatch(/1\.000,00/);
  });

  test('data padrao e o dia local (nao o dia UTC)', async ({ page }) => {
    test.fixme(true, 'BUG-06 (B25): data padrao usa toISOString() (UTC) e adianta o dia apos 21h');
    // 23:30 em Sao Paulo (UTC-3) = 02:30 UTC do dia seguinte
    await page.clock.install({ time: new Date('2026-11-11T23:30:00-03:00') });
    await go(page, '/new-transaction');
    await expect(page.locator('input[type="date"]'), 'BUG-06: toISOString() usa UTC e adianta o dia apos 21h').toHaveValue('2026-11-11');
  });

  test('transacao criada para o dia X aparece com a data X no extrato', async ({ page }) => {
    test.fixme(true, 'BUG-07 (B25): data salva como meia-noite UTC e exibida 1 dia antes em UTC-3');
    await createAccount(page, 'Conta G', '100');
    await go(page, '/new-transaction');
    await page.getByRole('spinbutton').fill('5');
    await page.getByPlaceholder('Ex: Mercado, Uber...').fill('Data E2E');
    await page.locator('input[type="date"]').fill('2026-03-15');
    await page.getByRole('button', { name: 'Confirmar Despesa' }).click();
    await go(page, '/transactions');
    await expect(
      page.getByText('15/03/2026'),
      'BUG-07: data salva como UTC 00:00 e exibida no fuso local aparece 1 dia antes',
    ).toBeVisible();
  });

  test('categoria rapida: criar nova categoria pelo formulario', async ({ page }) => {
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: /Nova/ }).click();
    await page.getByPlaceholder('Nome da Categoria').fill('Pets E2E');
    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(page.getByRole('button', { name: /Pets E2E/ })).toBeVisible();
  });

  test('despesa sem conta cadastrada da feedback ao usuario', async ({ page }) => {
    test.fixme(true, 'BUG-08: submit sem conta navega para home sem criar nem avisar');
    await go(page, '/new-transaction');
    await page.getByRole('spinbutton').fill('10');
    await page.getByRole('button', { name: 'Confirmar Despesa' }).click();
    // sem conta, a transacao ficaria orfa: o app deveria avisar ou bloquear (permanecer no form)
    await expect(page, 'BUG-08: submit sem conta navega para home sem criar/avisar').toHaveURL(/#\/new-transaction$/);
  });

  test('transferencia exige duas contas', async ({ page }) => {
    await createAccount(page, 'Origem E2E', '1000');
    await createAccount(page, 'Destino E2E', '0');
    await go(page, '/new-transaction');
    await page.getByRole('button', { name: 'Transf.' }).click();
    await page.getByRole('spinbutton').fill('200');
    await page.getByRole('button', { name: /^Confirmar/ }).click();
    await expect(page).toHaveURL(/#\/$/);
    await go(page, '/accounts');
    await expect(page.getByText('R$ 800')).toBeVisible();
    await expect(page.getByText('R$ 200')).toBeVisible();
  });
});
