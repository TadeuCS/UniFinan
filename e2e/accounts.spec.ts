import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, persistenceFixme, seedState } from './helpers';

test.describe('Contas', () => {
  test('formulario de nova conta carrega sem erros', async ({ page, errors }) => {
    await go(page, '/new-account');
    await expect(page.getByRole('heading', { name: 'Nova Conta' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Conta Corrente/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Nubank/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cadastrar Conta' })).toBeVisible();
    await auditA11y(page, 'account-form');
    await auditTouchTargets(page, 'account-form');
    expect(errors).toEqual([]);
  });

  test('campos tem label associada', async ({ page }) => {
    test.fixme(true, 'BUG-04: <label> sem htmlFor/aria; campos sem nome acessivel');
    await go(page, '/new-account');
    await expect(page.getByLabel('Nome Personalizado'), 'BUG-04: <label> sem htmlFor').toBeVisible();
    await expect(page.getByLabel('Saldo Atual')).toBeVisible();
  });

  test('nao cadastra conta sem nome/saldo', async ({ page }) => {
    await go(page, '/new-account');
    await page.getByRole('button', { name: 'Cadastrar Conta' }).click();
    await expect(page).toHaveURL(/#\/new-account$/);
  });

  test('criar conta: aparece em Contas e no dashboard', async ({ page }) => {
    await createAccount(page, 'Nubank E2E', '2500', /Poupança/);
    await expect(page.getByText('Nubank E2E').first()).toBeVisible();
    await go(page, '/accounts');
    await expect(page.getByText('Nubank E2E')).toBeVisible();
    await expect(page.getByText('R$ 2.500')).toBeVisible();
    await expect(page.getByText('Poupança')).toBeVisible();
  });

  test('conta criada persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Persist Conta', '10');
    await page.reload();
    await go(page, '/accounts');
    await expect(page.getByText('Persist Conta')).toBeVisible();
  });

  test('editar conta: renomear e alterar saldo', async ({ page }) => {
    await createAccount(page, 'Editar E2E', '100');
    await go(page, '/accounts');
    await page.getByRole('link', { name: /Editar E2E/ }).click();
    await page.getByRole('button', { name: 'edit', exact: true }).click();
    await expect(page).toHaveURL(/#\/edit-account\/.+/);
    await page.getByPlaceholder(/Ex: Nubank Salário/).fill('Renomeada E2E');
    await page.getByRole('spinbutton').first().fill('300');
    await page.getByRole('button', { name: 'Salvar Alterações' }).click();
    await go(page, '/accounts');
    await expect(page.getByText('Renomeada E2E')).toBeVisible();
    await expect(page.getByText('R$ 300')).toBeVisible();
  });

  test('excluir conta pede confirmacao e remove', async ({ page }) => {
    await createAccount(page, 'Excluir E2E', '100');
    await go(page, '/accounts');
    await page.getByRole('link', { name: /Excluir E2E/ }).click();
    await page.getByRole('button', { name: 'edit', exact: true }).click();
    let msg = '';
    page.once('dialog', async (d) => {
      msg = d.message();
      await d.dismiss();
    });
    await page.getByRole('button', { name: /Excluir Conta/ }).click();
    expect(msg).toContain('Tem certeza');
    await expect(page).toHaveURL(/#\/edit-account\//); // cancelou
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: /Excluir Conta/ }).click();
    await expect(page).not.toHaveURL(/#\/edit-account\//);
    await go(page, '/accounts');
    await expect(page.getByText('Excluir E2E')).toHaveCount(0);
  });

  test('lista /accounts: link "+ Nova Conta" leva ao formulario', async ({ page }) => {
    test.fixme(true, 'BUG-02 (B3): link "+ Nova Conta" aponta para #/add-account (rota inexistente)');
    await go(page, '/accounts');
    await page.getByRole('link', { name: '+ Nova Conta' }).click();
    await expect(page.getByRole('heading', { name: 'Nova Conta' }), 'BUG-02: link aponta para #/add-account (inexistente)').toBeVisible();
  });

  test('conta inexistente em /edit-account/:id volta para a home', async ({ page }) => {
    await go(page, '/edit-account/nao-existe');
    await expect(page).toHaveURL(/#\/$/);
  });

  test('estado vazio de /accounts orienta o usuario', async ({ page }) => {
    test.fixme(true, 'BUG-11: lista de contas vazia sem estado vazio/orientacao');
    await go(page, '/accounts');
    await expect(page.getByText(/nenhuma conta/i), 'BUG-11: lista vazia sem estado vazio/orientacao').toBeVisible();
  });

  test('dashboard com contas seed: lista e totaliza', async ({ page }) => {
    await seedState(page, {
      accounts: [
        { id: 'sa1', name: 'Seed Um', balance: 1000, type: 'CHECKING' },
        { id: 'sa2', name: 'Seed Dois', balance: 500, type: 'SAVINGS' },
      ],
    });
    await go(page, '/');
    await expect(page.getByText('Seed Um').first()).toBeVisible();
    await expect(page.getByText('Seed Dois').first()).toBeVisible();
  });
});
