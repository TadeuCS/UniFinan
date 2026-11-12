import { test, expect, go, isMobile, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createTransaction, dashboardBalanceText, persistenceFixme } from './helpers';

test.describe('Dashboard', () => {
  test('carrega sem erros e mostra elementos principais', async ({ page, errors }) => {
    await go(page, '/');
    await expect(page.getByRole('heading', { name: 'UniFinan', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mês anterior' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Próximo mês' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Organizar dashboard' })).toBeVisible();
    await expect(page.getByText('Entradas', { exact: true })).toBeVisible();
    await expect(page.getByText('Saídas', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Despesa/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Receita/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Fatura PDF/ })).toBeVisible();
    await auditA11y(page, 'dashboard');
    await auditTouchTargets(page, 'dashboard');
    expect(errors).toEqual([]);
  });

  test('navegador de mes avanca e volta', async ({ page }) => {
    await go(page, '/');
    const heading = page.getByRole('heading', { level: 2 }).filter({ hasText: /\d{4}$/ }).first();
    const before = (await heading.textContent()) ?? '';
    await page.getByRole('button', { name: 'Próximo mês' }).click();
    await expect(heading).not.toHaveText(before);
    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await expect(heading).toHaveText(before);
  });

  test('atalhos de acao levam aos formularios corretos', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('link', { name: /Despesa/ }).first().click();
    await expect(page).toHaveURL(/#\/new-transaction\?type=EXPENSE/);
    await expect(page.getByRole('button', { name: 'Confirmar Despesa' })).toBeVisible();
    await go(page, '/');
    await page.getByRole('link', { name: /Receita/ }).first().click();
    await expect(page).toHaveURL(/#\/new-transaction\?type=INCOME/);
    await expect(page.getByRole('button', { name: 'Confirmar Receita' })).toBeVisible();
    await go(page, '/');
    await page.getByRole('link', { name: /Fatura PDF/ }).click();
    await expect(page).toHaveURL(/#\/import-invoice/);
  });

  test('modal "Organizar Dashboard" abre, reordena e fecha', async ({ page }) => {
    await go(page, '/settings');
    await page.getByText('Personalizar Home').click();
    const dialogTitle = page.getByRole('heading', { name: 'Organizar Dashboard' });
    await expect(dialogTitle).toBeVisible();
    const first = page.locator('div[draggable="true"]').first();
    const firstName = (await first.innerText()).trim();
    // seta "para baixo" do primeiro item
    await first.locator('button').nth(1).click();
    await expect(page.locator('div[draggable="true"]').first()).not.toHaveText(firstName);
    await page.getByRole('button', { name: /Confirmar/ }).click();
    await expect(dialogTitle).toBeHidden();
  });

  test('botao do dashboard abre o modal Organizar Dashboard', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('button', { name: 'Organizar dashboard' }).click();
    // o botao na Home deveria abrir o mesmo modal ou levar a Configuracoes
    await expect(
      page.getByRole('heading', { name: 'Organizar Dashboard' }).or(page.getByRole('heading', { name: 'Configurações' })),
    ).toBeVisible();
  });

  test('saldo reflete conta, receita e despesa', async ({ page }) => {
    await createAccount(page, 'Conta E2E', '1000');
    await expect(page.getByText('Conta E2E').first()).toBeVisible();
    const inicial = await dashboardBalanceText(page);
    expect(inicial).toMatch(/1\.000,00/);
    await createTransaction(page, { amount: '100', description: 'Mercado E2E', category: 'Alimentação' });
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /900,00/ })).toBeVisible();
    await createTransaction(page, { type: 'Receita', amount: '250', description: 'Salario E2E', category: 'Salário' });
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /1\.150,00/ })).toBeVisible();
  });

  test('ocultar saldo: botao alterna estado e persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await go(page, '/');
    await page.getByRole('button', { name: 'Ocultar saldo' }).click();
    await expect(page.getByRole('button', { name: 'Mostrar saldo' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Mostrar saldo' })).toBeVisible();
    await page.getByRole('button', { name: 'Mostrar saldo' }).click();
    await expect(page.getByRole('button', { name: 'Ocultar saldo' })).toBeVisible();
  });

  test('ocultar saldo esconde os valores monetarios', async ({ page }) => {
    test.fixme(true, 'BUG-13: isBalanceHidden nunca e usado pelas telas; valores continuam visiveis');
    await createAccount(page, 'Conta Oculta', '1234');
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /1\.234,00/ })).toBeVisible();
    await page.getByRole('button', { name: 'Ocultar saldo' }).click();
    await expect(page.locator('main')).not.toContainText('1.234,00');
  });

  test('tema escuro aplica classe .dark e persiste apos reload', async ({ page }) => {
    await go(page, '/');
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test('sino de notificacoes leva a /notifications', async ({ page }) => {
    await go(page, '/');
    await page.locator('a[href="#/notifications"]').click();
    await expect(page.getByRole('heading', { name: 'Notificações' })).toBeVisible();
  });

  test('header e responsivo (menu so no mobile)', async ({ page }) => {
    await go(page, '/');
    const menu = page.getByRole('button', { name: 'Abrir menu lateral' });
    if (isMobile(page)) await expect(menu).toBeVisible();
    else await expect(menu).toBeHidden();
  });
});
