import { test, expect, go, isMobile, openMenu, auditTouchTargets } from './fixtures';
import { seedState } from './helpers';

// Meta seed: evita o crash do BUG-01 (/goals vazio) nos testes de navegacao
const GOAL = { id: 'g1', name: 'Meta Nav', targetAmount: 100, currentAmount: 10, monthlyContribution: 10, deadline: '2027-01-01T12:00:00.000Z', icon: 'flag' };

const MENU = [
  { name: /Visão Geral/, hash: '#/', heading: /^[a-zç]+ de \d{4}$/i, text: true },
  { name: /Extrato Completo/, hash: '#/transactions', heading: 'Extrato Completo' },
  { name: /Membros da Família/, hash: '#/members', heading: 'Membros da Família' },
  { name: /Contas Bancárias/, hash: '#/accounts', heading: 'Minhas Contas' },
  { name: /Cartões de Crédito/, hash: '#/cards', heading: 'Cartões de Crédito' },
  { name: /Categorias/, hash: '#/categories', heading: 'Categorias' },
  { name: /Sonhos & Objetivos/, hash: '#/goals', heading: 'Sonhos & Metas', bug: 'BUG-01: /goals quebra com tela em branco (EmptyState nao importado)' },
  { name: /Orçamentos/, hash: '#/budgets', heading: 'Orçamentos Mensais' },
  { name: /Relatórios/, hash: '#/reports', heading: 'Relatórios Avançados' },
  { name: /Conquistas/, hash: '#/gamification', heading: 'Conquistas do Casal' },
  { name: /Configurações/, hash: '#/settings', heading: 'Configurações' },
];

test.describe('Navegacao', () => {
  for (const item of MENU) {
    test(`menu lateral abre ${item.hash}`, async ({ page }) => {
      test.fixme(!!item.bug, item.bug);
      await go(page, item.hash === '#/' ? '/transactions' : '/');
      await openMenu(page);
      await page.getByRole('link', { name: item.name }).click();
      await expect(page).toHaveURL(new RegExp(`${item.hash.replace('/', '\\/')}$`));
      if ('text' in item) await expect(page.getByText(item.heading).first()).toBeVisible();
      else await expect(page.getByRole('heading', { name: item.heading }).first()).toBeVisible();
    });
  }

  test('drawer mobile abre e fecha ao navegar', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    const aside = page.getByRole('link', { name: /Extrato Completo/ });
    await page.getByRole('button', { name: 'Abrir menu lateral' }).click();
    await expect(aside).toBeVisible();
    await aside.click();
    await expect(page).toHaveURL(/#\/transactions$/);
    // drawer fecha: a nav inferior volta a aparecer
    await expect(page.locator('nav')).toBeVisible();
  });

  test('drawer mobile tem forma de fechar (Esc ou botao)', async ({ page }) => {
    test.fixme(true, 'BUG-24: drawer mobile nao fecha com Esc (sem tratamento de teclado/dialog)');
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    await page.getByRole('button', { name: 'Abrir menu lateral' }).click();
    await expect(page.getByRole('link', { name: /Extrato Completo/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: /Extrato Completo/ })).toBeHidden();
  });

  test('sidebar desktop sempre visivel', async ({ page }) => {
    test.skip(isMobile(page), 'apenas desktop');
    await go(page, '/');
    await expect(page.getByRole('complementary')).toBeVisible();
    await expect(page.getByRole('link', { name: /Extrato Completo/ })).toBeVisible();
  });

  test('navegacao inferior (mobile) alterna entre abas principais', async ({ page }) => {
    test.skip(!isMobile(page), 'apenas mobile');
    await seedState(page, { goals: [GOAL] });
    await go(page, '/');
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();
    await nav.getByRole('link', { name: /Extrato/ }).click();
    await expect(page).toHaveURL(/#\/transactions$/);
    await nav.getByRole('link', { name: /Sonhos/ }).click();
    await expect(page).toHaveURL(/#\/goals$/);
    await nav.getByRole('link', { name: /Jogar/ }).click();
    await expect(page).toHaveURL(/#\/gamification$/);
    await expect(page.getByRole('heading', { name: 'Conquistas do Casal' })).toBeVisible();
    await nav.getByRole('link', { name: /Início/ }).click();
    await expect(page).toHaveURL(/#\/$/);
    await nav.locator('a[href="#/new-transaction"]').click();
    await expect(page).toHaveURL(/#\/new-transaction$/);
    await expect(nav).toBeHidden();
  });

  test('nav inferior: alvos de toque e nomes acessiveis', async ({ page }) => {
    test.fixme(true, 'BUG-26: FAB "+" da nav inferior sem nome acessivel (link so com icone)');
    test.skip(!isMobile(page), 'apenas mobile');
    await go(page, '/');
    await auditTouchTargets(page, 'nav inferior', page.locator('nav'));
    // o botao "+" (FAB) nao tem texto nem aria-label
    const fab = page.locator('nav a[href="#/new-transaction"]');
    const label = (await fab.getAttribute('aria-label')) || (await fab.innerText()).replace(/add/i, '').trim();
    test.info().annotations.push({ type: 'a11y', description: `FAB "+" nome acessivel: "${label}"` });
    expect(label.length, 'FAB "+" da nav inferior sem nome acessivel').toBeGreaterThan(0);
  });

  test('botao voltar das telas de gerenciamento retorna', async ({ page }) => {
    await go(page, '/');
    await go(page, '/categories');
    await page.getByRole('button', { name: 'arrow_back' }).click();
    await expect(page).not.toHaveURL(/#\/categories$/);
  });

  test('rotas de gerenciamento direcionam para rotas existentes (links de "+ Nova Conta" / "+ Novo Cartao")', async ({ page }) => {
    test.fixme(true, 'BUG-02 (B2/B3): links "+ Nova Conta"/"+ Novo Cartao" apontam para rotas inexistentes (/add-account, /add-card)');
    await go(page, '/accounts');
    await page.getByRole('link', { name: '+ Nova Conta' }).click();
    await expect(page.getByRole('heading', { name: 'Nova Conta' }), 'BUG-02: link aponta para #/add-account (rota inexistente)').toBeVisible();
  });

  test('rota desconhecida nao deixa a tela em branco', async ({ page }) => {
    test.fixme(true, 'BUG-03: sem rota catch-all, rota desconhecida renderiza pagina totalmente vazia');
    await go(page, '/');
    await page.goto('/#/rota-que-nao-existe');
    await expect(page.locator('body')).not.toHaveText('');
  });

  test('/login redireciona para home quando ja autenticado (demo)', async ({ page }) => {
    await go(page, '/login');
    await expect(page).toHaveURL(/#\/$/);
  });
});
