import { test, expect, go, goDeep, isMobile, openMenu, auditTouchTargets } from './fixtures';

const MENU: { name: string; hash: string; heading: string | RegExp }[] = [
  { name: 'Início', hash: '#/', heading: /^[a-zç]+ de \d{4}$/i },
  { name: 'Extrato', hash: '#/transactions', heading: 'Extrato Completo' },
  { name: 'Notificações', hash: '#/notifications', heading: 'Notificações' },
  { name: 'Contas', hash: '#/accounts', heading: 'Contas' },
  { name: 'Cartões', hash: '#/cards', heading: 'Cartões de crédito' },
  { name: 'Categorias', hash: '#/categories', heading: 'Categorias' },
  { name: 'Membros', hash: '#/members', heading: 'Membros' },
  { name: 'Orçamentos', hash: '#/budgets', heading: 'Orçamentos' },
  { name: 'Metas', hash: '#/goals', heading: 'Metas' },
  { name: 'Relatórios', hash: '#/reports', heading: 'Relatórios' },
  { name: 'Conquistas', hash: '#/gamification', heading: 'Conquistas' },
  { name: 'Importar fatura', hash: '#/import-invoice', heading: 'Importar fatura' },
  { name: 'Configurações', hash: '#/settings', heading: 'Configurações' },
];

test.describe('Navegacao', () => {
  for (const item of MENU) {
    test(`menu lateral abre ${item.hash}`, async ({ page }) => {
      await go(page, item.hash === '#/' ? '/transactions' : '/');
      await openMenu(page);
      await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: new RegExp(`^${item.name}`) }).click();
      await expect(page).toHaveURL(new RegExp(`${item.hash.replace('/', '\\/')}$`));
      const main = page.getByRole('main');
      if (typeof item.heading === 'string') await expect(main.getByRole('heading', { name: item.heading }).first()).toBeVisible();
      else await expect(main.getByText(item.heading).first()).toBeVisible();
    });
  }

  test('drawer mobile abre, tem dialogo nomeado e fecha ao navegar', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    const link = page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: /^Extrato/ });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/#\/transactions$/);
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible();
  });

  test('drawer mobile fecha com Esc e pelo botao Fechar menu', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    const menu = page.getByRole('navigation', { name: 'Menu' });
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page.getByRole('button', { name: 'Fechar menu' }).click();
    await expect(menu).toBeHidden();
  });

  test('sidebar desktop sempre visivel', async ({ page }) => {
    test.skip(isMobile(page), 'apenas desktop');
    await go(page, '/');
    await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sair da conta' })).toBeVisible();
  });

  test('navegacao inferior (mobile) alterna entre abas principais', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    await expect(nav).toBeVisible();
    await nav.getByRole('link', { name: /Extrato/ }).click();
    await expect(page).toHaveURL(/#\/transactions$/);
    await nav.getByRole('link', { name: /Metas/ }).click();
    await expect(page).toHaveURL(/#\/goals$/);
    await nav.getByRole('link', { name: /Conquistas/ }).click();
    await expect(page).toHaveURL(/#\/gamification$/);
    await nav.getByRole('link', { name: /Início/ }).click();
    await expect(page).toHaveURL(/#\/$/);
    await nav.getByRole('link', { name: 'Nova transação' }).click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
    await expect(nav).toBeHidden();
  });

  test('nav inferior: alvos de toque >= 44px e nomes acessiveis', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    await auditTouchTargets(page, 'nav inferior', nav);
    for (const l of await nav.getByRole('link').all()) {
      const box = await l.boundingBox();
      expect(box!.height, 'altura do alvo de toque').toBeGreaterThanOrEqual(44);
    }
  });

  test('botao voltar das telas de gerenciamento retorna', async ({ page }) => {
    await go(page, '/');
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page).not.toHaveURL(/#\/categories$/);
  });

  test('rota desconhecida nao deixa a tela em branco', async ({ page }) => {
    await go(page, '/');
    await page.goto('/#/rota-que-nao-existe');
    await expect(page.getByText('Página não encontrada')).toBeVisible();
  });

  test('/login redireciona para home quando ja autenticado (demo)', async ({ page }) => {
    await go(page, '/login');
    await expect(page).toHaveURL(/#\/$/);
  });

  test('carga direta (F5/deep link) em rota privada mantem a rota', async ({ page }) => {
    await goDeep(page, '/transactions');
    await expect(page).toHaveURL(/#\/transactions$/);
  });

  test('falha ao carregar o chunk de uma tela mostra o ErrorBoundary e mantem o shell', async ({ page }) => {
    // bloqueia o modulo da tela Metas: chunk com hash no build (assets/Goals-*.js) ou o modulo-fonte no dev server
    await page.route(/(\/assets\/Goals[^/]*\.js|\/src\/pages\/goals\/ui\/Goals\.tsx)/, (route) => route.abort());
    await go(page, '/');
    await page.goto('/#/goals');
    // lazyWithRetry: tenta de novo, recarrega a pagina uma vez e entao entrega o erro ao ErrorBoundary
    await expect(page.getByText('Algo deu errado ao carregar esta tela')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Recarregar' })).toBeVisible();
    // o shell (menu/navegacao) continua utilizavel
    if (isMobile(page)) await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
    else await expect(page.getByRole('navigation').first()).toBeVisible();
  });
});
