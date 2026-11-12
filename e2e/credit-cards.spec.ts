import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createCard, fillAndSubmitTransaction, persistenceFixme } from './helpers';

test.describe('Cartoes de credito', () => {
  test('lista vazia: estado vazio leva ao cadastro', async ({ page, errors }) => {
    await go(page, '/cards');
    await expect(page.getByRole('heading', { name: 'Cartões de crédito', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nenhum cartão ainda' })).toBeVisible();
    await auditA11y(page, 'cards');
    expect(errors).toEqual([]);
    await page.getByRole('button', { name: 'Cadastrar primeiro cartão' }).click();
    await expect(page).toHaveURL(/#\/new-credit-card$/);
  });

  test('formulario de novo cartao carrega com labels e previa', async ({ page, errors }) => {
    await go(page, '/new-credit-card');
    await expect(page.getByRole('heading', { name: 'Novo cartão de crédito' })).toBeVisible();
    await expect(page.getByLabel('Apelido do cartão')).toBeVisible();
    await expect(page.getByLabel(/Limite total/)).toBeVisible();
    await expect(page.getByLabel('Dia de fechamento')).toBeVisible();
    await expect(page.getByLabel('Dia de vencimento')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Cor do cartão' })).toBeVisible();
    await page.getByLabel('Apelido do cartão').fill('Previa E2E');
    await expect(page.getByRole('img', { name: /Prévia do cartão Previa E2E/ })).toBeVisible();
    await auditA11y(page, 'credit-card-form');
    await auditTouchTargets(page, 'credit-card-form');
    expect(errors).toEqual([]);
  });

  test('sem conta: orienta a cadastrar conta antes do cartao', async ({ page }) => {
    await go(page, '/new-credit-card');
    await page.getByLabel('Apelido do cartão').fill('Sem Conta');
    await page.getByLabel(/Limite total/).fill('1000');
    await page.getByRole('button', { name: 'Cadastrar cartão' }).click();
    await expect(page).toHaveURL(/#\/new-credit-card$/);
    await expect(page.getByRole('alert').filter({ hasText: 'Crie uma conta primeiro' })).toBeVisible();
  });

  test('criar cartao vinculado a uma conta: aparece em /cards', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao E2E', '5000');
    const card = page.getByRole('link', { name: /Cartao E2E/ });
    await expect(card).toContainText('5.000,00');
    await expect(card).toContainText('Vence 10');
  });

  test('cartao criado persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao Persist');
    await page.reload();
    await go(page, '/cards');
    await expect(page.getByRole('link', { name: /Cartao Persist/ })).toBeVisible();
  });

  test('link do cartao abre a edicao (rota existente)', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao Link');
    await page.getByRole('link', { name: /Cartao Link/ }).click();
    await expect(page).toHaveURL(/#\/edit-credit-card\/.+/);
    await expect(page.getByLabel('Apelido do cartão')).toHaveValue('Cartao Link');
  });

  test('"Novo cartao" na lista leva ao formulario', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao A');
    await page.getByRole('button', { name: 'Novo cartão' }).click();
    await expect(page.getByRole('heading', { name: 'Novo cartão de crédito' })).toBeVisible();
  });

  test('editar cartao: renomear e salvar', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao Antigo', '1000');
    await page.getByRole('link', { name: /Cartao Antigo/ }).click();
    await page.getByLabel('Apelido do cartão').fill('Cartao Novo');
    await page.getByRole('button', { name: /^Salvar/ }).first().click();
    await go(page, '/cards');
    await expect(page.getByRole('link', { name: /Cartao Novo/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Cartao Antigo/ })).toHaveCount(0);
  });

  test('compra no cartao entra na fatura atual', async ({ page }) => {
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao Compra');
    await go(page, '/new-transaction');
    await fillAndSubmitTransaction(page, { amount: '200', description: 'Compra no cartao', from: 'Cartao Compra' });
    await go(page, '/cards');
    await expect(page.getByRole('link', { name: /Cartao Compra/ })).toContainText('200,00');
  });

  test('importar fatura em PDF a partir de /cards', async ({ page }) => {
    await go(page, '/cards');
    await page.getByRole('button', { name: 'Importar fatura em PDF' }).click();
    await expect(page).toHaveURL(/#\/import-invoice/);
  });

  test('barra de acoes fixa do cartao nao cobre o menu lateral (desktop)', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'apenas desktop');
    await createAccount(page, 'Conta Cartao', '1000');
    await createCard(page, 'Cartao Barra');
    await page.getByRole('link', { name: /Cartao Barra/ }).click();
    const save = page.getByRole('button', { name: /^Salvar/ }).first();
    await expect(save).toBeVisible();
    const sidebar = await page.getByRole('navigation', { name: 'Menu' }).boundingBox();
    const box = await save.boundingBox();
    expect(box!.x, 'botao Salvar deve ficar a direita do menu lateral').toBeGreaterThanOrEqual(sidebar!.x + sidebar!.width - 1);
    // o menu continua clicavel
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: /^Contas/ }).click();
    await expect(page).toHaveURL(/#\/accounts$/);
  });
});
