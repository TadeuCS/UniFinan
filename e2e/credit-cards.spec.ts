import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, persistenceFixme, selectByText } from './helpers';

test.describe('Cartoes de credito', () => {
  test('formulario de novo cartao carrega sem erros', async ({ page, errors }) => {
    await go(page, '/new-credit-card');
    await expect(page.getByRole('heading', { name: 'Novo Cartão de Crédito' })).toBeVisible();
    await expect(page.getByPlaceholder('Ex: Nubank, Azul Visa...')).toBeVisible();
    await expect(page.getByRole('button', { name: /Roxo/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cadastrar Cartão' })).toBeVisible();
    await auditA11y(page, 'credit-card-form');
    await auditTouchTargets(page, 'credit-card-form');
    expect(errors).toEqual([]);
  });

  test('criar cartao vinculado a uma conta: aparece em /cards', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao E2E');
    await page.getByRole('button', { name: /Roxo/ }).click();
    await page.getByRole('spinbutton').fill('5000');
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    await expect(page).toHaveURL(/#\/$/);
    await go(page, '/cards');
    await expect(page.getByText('Cartao E2E')).toBeVisible();
  });

  test('cartao criado persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Conta Cartao', '1000');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao Persist');
    await page.getByRole('spinbutton').fill('5000');
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    await page.reload();
    await go(page, '/cards');
    await expect(page.getByText('Cartao Persist')).toBeVisible();
  });

  test('despesa no cartao aparece como Credito no extrato e nao reduz saldo da conta', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao Compra');
    await page.getByRole('spinbutton').fill('5000');
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    await go(page, '/new-transaction');
    await page.getByRole('spinbutton').fill('200');
    await page.getByPlaceholder('Ex: Mercado, Uber...').fill('Compra no cartao');
    await selectByText(page.getByRole('combobox'), 'Cartao Compra');
    await page.getByRole('button', { name: 'Confirmar Despesa' }).click();
    await go(page, '/transactions');
    await expect(page.getByText('Compra no cartao')).toBeVisible();
    await expect(page.getByText('Crédito', { exact: true })).toBeVisible();
    await go(page, '/');
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /1\.000,00/ })).toBeVisible();
  });

  test('nao cadastra cartao sem conta: orientacao clara ao usuario', async ({ page }) => {
    test.fixme(true, 'BUG-14: mensagem generica; nao diz que falta cadastrar uma conta');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Sem Conta');
    await page.getByRole('spinbutton').fill('1000');
    let alertMsg = '';
    page.once('dialog', async (d) => {
      alertMsg = d.message();
      await d.accept();
    });
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    await expect(page).toHaveURL(/#\/new-credit-card$/);
    expect(alertMsg, 'BUG-14: mensagem generica; nao diz que falta cadastrar uma conta').toMatch(/conta/i);
  });

  test('editar cartao: renomear e salvar', async ({ page }) => {
    // o botao Salvar fica numa barra fixa animada; dispatchEvent evita o espera de "stable" (ver B21)
    await createAccount(page, 'Conta Cartao', '1000');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao Antigo');
    await page.getByRole('spinbutton').fill('1000');
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    const id = await page.evaluate(() => JSON.parse(localStorage.getItem('finance_app_state_v4') || '{}').creditCards?.[0]?.id);
    expect(id).toBeTruthy();
    await go(page, `/edit-credit-card/${id}`);
    await expect(page.getByPlaceholder('Ex: Nubank, Azul Visa...')).toHaveValue('Cartao Antigo');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao Novo');
    await page.getByRole('button', { name: 'Salvar', exact: true }).dispatchEvent('click');
    await go(page, '/cards');
    await expect(page.getByText('Cartao Novo')).toBeVisible();
  });

  test('lista /cards: links levam as rotas existentes', async ({ page }) => {
    test.fixme(true, 'BUG-02 (B2): link do cartao aponta para #/edit-card/:id (rota inexistente)');
    await createAccount(page, 'Conta Cartao', '1000');
    await go(page, '/new-credit-card');
    await page.getByPlaceholder('Ex: Nubank, Azul Visa...').fill('Cartao Link');
    await page.getByRole('spinbutton').fill('1000');
    await page.getByRole('button', { name: 'Cadastrar Cartão' }).click();
    await go(page, '/cards');
    await page.getByRole('link', { name: /Cartao Link/ }).click();
    await expect(page.getByPlaceholder('Ex: Nubank, Azul Visa...'), 'BUG-02: link aponta para #/edit-card/:id (inexistente)').toHaveValue('Cartao Link');
  });

  test('botao "+ Novo Cartao" leva ao formulario', async ({ page }) => {
    test.fixme(true, 'BUG-02 (B2): link "+ Novo Cartao" aponta para #/add-card (rota inexistente)');
    await go(page, '/cards');
    await page.getByRole('link', { name: '+ Novo Cartão' }).click();
    await expect(page.getByRole('heading', { name: 'Novo Cartão de Crédito' }), 'BUG-02: link aponta para #/add-card (inexistente)').toBeVisible();
  });
});
