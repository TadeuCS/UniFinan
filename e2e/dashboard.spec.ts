import { test, expect, go, isMobile, auditA11y, auditTouchTargets } from './fixtures';
import { balanceRegion, createAccount, createCard, createTransaction } from './helpers';

test.describe('Dashboard', () => {
  test('carrega sem erros e mostra elementos principais', async ({ page, errors }) => {
    await go(page, '/');
    await expect(page.getByRole('button', { name: 'Mês anterior' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Próximo mês' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Organizar início' })).toBeVisible();
    await expect(balanceRegion(page)).toBeVisible();
    const quick = page.getByRole('navigation', { name: 'Ações rápidas' });
    for (const n of ['Despesa', 'Receita', 'Escanear', 'Fatura']) await expect(quick.getByRole('link', { name: n })).toBeVisible();
    for (const n of ['Contas', 'Cartões', 'Orçamentos']) await expect(page.getByRole('region', { name: n })).toBeVisible();
    await auditA11y(page, 'dashboard');
    await auditTouchTargets(page, 'dashboard');
    expect(errors).toEqual([]);
  });

  test('estados vazios de contas e cartoes levam ao cadastro', async ({ page }) => {
    await go(page, '/');
    await expect(page.getByText('Nenhuma conta cadastrada ainda.')).toBeVisible();
    await page.getByRole('link', { name: 'Adicionar conta' }).click();
    await expect(page).toHaveURL(/#\/new-account$/);
    await go(page, '/');
    await page.getByRole('link', { name: 'Adicionar cartão' }).click();
    await expect(page).toHaveURL(/#\/new-credit-card$/);
  });

  test('navegador de mes avanca e volta', async ({ page }) => {
    await go(page, '/');
    const label = page.getByText(/^[a-zç]+ de \d{4}$/i).first();
    const before = (await label.textContent()) ?? '';
    await page.getByRole('button', { name: 'Próximo mês' }).click();
    await expect(label).not.toHaveText(before);
    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await expect(label).toHaveText(before);
  });

  test('atalhos de acao levam aos formularios corretos', async ({ page }) => {
    await go(page, '/');
    const quick = page.getByRole('navigation', { name: 'Ações rápidas' });
    await quick.getByRole('link', { name: 'Despesa' }).click();
    await expect(page).toHaveURL(/#\/new-transaction\?type=EXPENSE/);
    await expect(page.getByRole('button', { name: 'Salvar despesa' })).toBeVisible();
    await go(page, '/');
    await quick.getByRole('link', { name: 'Receita' }).click();
    await expect(page).toHaveURL(/#\/new-transaction\?type=INCOME/);
    await expect(page.getByRole('button', { name: 'Salvar receita' })).toBeVisible();
    await go(page, '/');
    await quick.getByRole('link', { name: 'Fatura' }).click();
    await expect(page).toHaveURL(/#\/import-invoice/);
  });

  test('"Organizar inicio" abre o dialogo, reordena e fecha', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('button', { name: 'Organizar início' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const down = dialog.getByRole('button', { name: /descer|para baixo/i }).first();
    await expect(down).toBeVisible();
    await down.click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('saldo reflete conta, receita e despesa', async ({ page }) => {
    await createAccount(page, 'Conta E2E', '1000');
    await go(page, '/');
    await expect(balanceRegion(page)).toContainText('R$ 1.000,00');
    await createTransaction(page, { amount: '100', description: 'Mercado E2E', category: 'Alimentação' });
    await expect(balanceRegion(page)).toContainText('R$ 900,00');
    await expect(balanceRegion(page)).toContainText(/Saídas\s*R\$\s100,00/);
    await createTransaction(page, { type: 'Receita', amount: '250', description: 'Salario E2E', category: 'Salário' });
    await expect(balanceRegion(page)).toContainText('R$ 1.150,00');
    await expect(balanceRegion(page)).toContainText(/Entradas\s*R\$\s250,00/);
  });

  test('dashboard lista contas, cartoes e gasto no orcamento da categoria', async ({ page }) => {
    await createAccount(page, 'Conta Dash', '2000');
    await createCard(page, 'Cartao Dash');
    await createTransaction(page, { amount: '750', description: 'Mercado Dash', category: 'Alimentação' });
    const contas = page.getByRole('region', { name: 'Contas' });
    await expect(contas.getByRole('link', { name: /Conta Dash/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Cartões' }).getByRole('link', { name: /Cartao Dash/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Orçamentos' })).toContainText(/Alimentação\s*R\$\s750 de R\$\s1\.500 · 50%/);
  });

  test('ocultar valores mascara o saldo do dashboard e alterna o botao', async ({ page }) => {
    await createAccount(page, 'Conta Oculta', '1234');
    await go(page, '/');
    await expect(balanceRegion(page)).toContainText('1.234,00');
    await page.getByRole('button', { name: 'Ocultar valores' }).click();
    await expect(page.getByRole('button', { name: 'Mostrar valores' })).toBeVisible();
    await expect(page.locator('main')).not.toContainText('1.234,00');
    await page.getByRole('button', { name: 'Mostrar valores' }).click();
    await expect(balanceRegion(page)).toContainText('1.234,00');
  });

  test('tema escuro aplica classe .dark', async ({ page }) => {
    await go(page, '/');
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Ativar tema claro' }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test('sino de notificacoes leva a /notifications', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('link', { name: 'Notificações' }).first().click();
    await expect(page.getByRole('heading', { name: 'Notificações' })).toBeVisible();
  });

  test('cartao de nivel leva a conquistas', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('main').getByRole('link', { name: /Nível 1/ }).click();
    await expect(page).toHaveURL(/#\/gamification$/);
  });

  test('menu so aparece no mobile', async ({ page }) => {
    await go(page, '/');
    const menu = page.getByRole('button', { name: /menu/i });
    if (isMobile(page)) await expect(menu.first()).toBeVisible();
    else await expect(page.getByRole('complementary')).toBeVisible();
  });
});
