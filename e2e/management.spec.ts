import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createTransaction, persistenceFixme } from './helpers';

test.describe('Membros', () => {
  test('carrega com o usuario atual e sem erros', async ({ page, errors }) => {
    await go(page, '/members');
    await expect(page.getByRole('heading', { name: 'Membros da Família' })).toBeVisible();
    await expect(page.getByRole('main').getByText('Arthur (Admin)').first()).toBeVisible();
    await expect(page.getByText('Administrador')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ Convidar' })).toBeVisible();
    await auditA11y(page, 'members');
    expect(errors).toEqual([]);
  });

  test('convidar membro: abre modal, valida e adiciona', async ({ page }) => {
    await go(page, '/members');
    await page.getByRole('button', { name: '+ Convidar' }).click();
    await expect(page.getByRole('heading', { name: 'Convidar Membro' })).toBeVisible();
    await page.locator('form input').first().fill('Maria E2E');
    await page.locator('form input[type="email"]').fill('maria@example.com');
    await page.getByRole('button', { name: 'Salvar e Gerar Link' }).click();
    await expect(page.getByText('Maria E2E').first()).toBeVisible();
  });
});

test.describe('Categorias', () => {
  test('carrega grupos Despesas e Receitas', async ({ page, errors }) => {
    await go(page, '/categories');
    await expect(page.getByRole('heading', { name: 'Categorias' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Despesas' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Receitas' })).toBeVisible();
    await expect(page.getByText('Alimentação')).toBeVisible();
    await auditA11y(page, 'categories');
    await auditTouchTargets(page, 'categories');
    expect(errors).toEqual([]);
  });

  test('criar categoria aparece na lista e no formulario de transacao', async ({ page }) => {
    await go(page, '/categories');
    await page.getByRole('button', { name: '+ Nova' }).click();
    await expect(page.getByRole('heading', { name: 'Nova Categoria' })).toBeVisible();
    await page.locator('form input').first().fill('Cat E2E');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByText('Cat E2E')).toBeVisible();
    await go(page, '/new-transaction');
    await expect(page.getByRole('button', { name: /Cat E2E/ })).toBeVisible();
  });

  test('editar categoria: renomear', async ({ page }) => {
    await go(page, '/categories');
    await page.getByText('Lazer').click();
    await expect(page.getByRole('heading', { name: 'Editar Categoria' })).toBeVisible();
    await page.locator('form input').first().fill('Diversao E2E');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByText('Diversao E2E')).toBeVisible();
    await expect(page.getByText('Lazer', { exact: true })).toHaveCount(0);
  });

  test('excluir categoria (deveria existir)', async ({ page }) => {
    test.fixme(true, 'BUG-15 (B20): nao ha como excluir categoria');
    await go(page, '/categories');
    await page.getByText('Lazer').click();
    await expect(
      page.getByRole('button', { name: /Excluir|Remover|Apagar/ }),
      'BUG-15: nao ha como excluir uma categoria na UI',
    ).toBeVisible();
  });

  test('categoria persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await go(page, '/categories');
    await page.getByRole('button', { name: '+ Nova' }).click();
    await page.locator('form input').first().fill('Persist E2E');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await page.reload();
    await go(page, '/categories');
    await expect(page.getByText('Persist E2E')).toBeVisible();
  });

  test('modal de categoria permite escolher tipo, icone e cor', async ({ page }) => {
    test.fixme(true, 'BUG-16 (B20): modal de categoria so tem Nome (sem tipo/icone/cor)');
    await go(page, '/categories');
    await page.getByRole('button', { name: '+ Nova' }).click();
    // o estado de tipo/icone/cor existe no componente mas o modal so tem "Nome"
    const controls = await page.locator('div.fixed form').getByRole('button').count();
    expect(controls, 'BUG-16: nao e possivel criar categoria de Receita nem escolher icone/cor (modal so tem Nome)').toBeGreaterThan(1);
  });
});

test.describe('Orcamentos', () => {
  test('carrega e lista categorias de despesa com meta', async ({ page, errors }) => {
    await go(page, '/budgets');
    await expect(page.getByRole('heading', { name: 'Orçamentos Mensais' })).toBeVisible();
    await expect(page.getByText('Meta atual: R$ 1.500')).toBeVisible();
    await auditA11y(page, 'budgets');
    await auditTouchTargets(page, 'budgets');
    expect(errors).toEqual([]);
  });

  test('editar limite de orcamento atualiza', async ({ page }) => {
    await go(page, '/budgets');
    const row = page.locator('div', { has: page.getByText('Lazer', { exact: true }) }).filter({ has: page.getByRole('button') }).last();
    await row.getByRole('button').click();
    await page.getByRole('spinbutton').fill('777');
    await page.getByRole('button').filter({ has: page.locator('span', { hasText: 'check' }) }).click();
    await expect(page.getByText('Meta atual: R$ 777')).toBeVisible();
  });

  test('limite de orcamento persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await go(page, '/budgets');
    await page.getByRole('button').filter({ has: page.locator('span', { hasText: 'edit' }) }).first().click();
    await page.getByRole('spinbutton').fill('888');
    await page.getByRole('button').filter({ has: page.locator('span', { hasText: 'check' }) }).click();
    await page.reload();
    await go(page, '/budgets');
    await expect(page.getByText('Meta atual: R$ 888')).toBeVisible();
  });

  test('botoes de editar tem nome acessivel', async ({ page }) => {
    test.fixme(true, 'BUG-17: botoes so-icone sem aria-label');
    await go(page, '/budgets');
    const btn = page.getByRole('button', { name: /editar|edit/i }).first();
    await expect(btn).toBeVisible();
    const label = await btn.getAttribute('aria-label');
    expect(label, 'BUG-17: botoes so-icone sem aria-label (nome vem do texto da fonte de icones)').toBeTruthy();
  });

  test('dashboard reflete gasto na categoria do orcamento', async ({ page }) => {
    await createAccount(page, 'Conta Orc', '5000');
    await createTransaction(page, { amount: '750', description: 'Mercado Orc', category: 'Alimentação' });
    await expect(page.locator('main')).toContainText(/Alimentação\s*50%/);
  });
});

test.describe('Relatorios', () => {
  test('carrega sem erros com filtros e totais', async ({ page, errors }) => {
    await go(page, '/reports');
    await expect(page.getByRole('heading', { name: 'Relatórios Avançados' })).toBeVisible();
    await expect(page.getByText('Receitas', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Despesas', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Fluxo Diário' })).toBeVisible();
    await auditA11y(page, 'reports');
    expect(errors).toEqual([]);
  });

  test('seletor de ano inclui o ano corrente e o seleciona por padrao', async ({ page }) => {
    test.fixme(true, 'BUG-18 (B19): anos fixos 2023-2025; ano atual ausente');
    await go(page, '/reports');
    const year = new Date().getFullYear().toString();
    const select = page.getByRole('combobox').nth(1);
    await expect(select.locator('option', { hasText: year }), 'BUG-18: anos fixos 2023-2025; ano atual nao existe').toHaveCount(1);
  });

  test('transacao do mes corrente aparece nos totais', async ({ page }) => {
    await createAccount(page, 'Conta Rel', '1000');
    await createTransaction(page, { type: 'Receita', amount: '400', description: 'Rel receita', category: 'Salário' });
    await go(page, '/reports');
    await expect(page.getByText('R$ 400').first()).toBeVisible();
  });
});

test.describe('Configuracoes', () => {
  test('carrega com secoes principais', async ({ page, errors }) => {
    await go(page, '/settings');
    await expect(page.getByRole('heading', { name: 'Configurações' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Notificações Inteligentes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Segurança' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Integrações' })).toBeVisible();
    await expect(page.getByText('UniFinan v')).toBeVisible();
    await auditA11y(page, 'settings');
    await auditTouchTargets(page, 'settings');
    expect(errors).toEqual([]);
  });

  test('switch de tema escuro aplica .dark e persiste', async ({ page }) => {
    persistenceFixme(test);
    await go(page, '/settings');
    const html = page.locator('html');
    await page.getByRole('switch').first().click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
  });

  test('switch ocultar saldos alterna o estado', async ({ page }) => {
    await go(page, '/settings');
    await expect(page.getByText('Visível', { exact: true })).toBeVisible();
    await page.getByRole('switch').nth(1).click();
    await expect(page.getByText('Oculto', { exact: true })).toBeVisible();
  });

  test('idioma: trocar para English altera os textos', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await page.getByRole('button', { name: 'Português' }).click();
    await expect(page.getByRole('heading', { name: 'Configurações' })).toBeVisible();
  });

  test('switches tem nome acessivel', async ({ page }) => {
    test.fixme(true, 'BUG-19: role=switch sem nome acessivel');
    await go(page, '/settings');
    const sw = page.getByRole('switch').first();
    const name = (await sw.getAttribute('aria-label')) ?? (await sw.getAttribute('aria-labelledby'));
    expect(name, 'BUG-19: role=switch sem nome acessivel').toBeTruthy();
  });

  test('"Sair da Conta" retorna a tela de login ou mantem sessao demo', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('main').getByRole('button', { name: /Sair da Conta/ }).click();
    await expect(page.locator('body')).toBeVisible();
    // modo demo com SKIP_LOGIN: ao sair o usuario deveria ir para /login
    await expect(page).toHaveURL(/#\/(login)?$/);
  });
});
