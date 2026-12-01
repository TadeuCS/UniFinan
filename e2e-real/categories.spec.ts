import type { Page } from '@playwright/test';
import { test, expect, go, reload } from './fixtures';
import { createAccount, createTransaction } from './helpers';

async function createCategory(page: Page, name: string) {
  await go(page, '/categories');
  await page.getByRole('button', { name: 'Nova categoria' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Nova categoria' });
  await dialog.getByLabel('Nome').fill(name);
  await dialog.getByRole('button', { name: /Salvar|Criar/ }).last().click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}

test.describe('Categorias e orcamentos (modo real)', () => {
  test('criar, editar e excluir categoria propria persistem apos F5', async ({ app: page, user, db }) => {
    await createCategory(page, 'Pets Real');
    await reload(page);
    await go(page, '/categories');
    await expect(page.getByText('Pets Real', { exact: true })).toBeVisible();
    const [row] = await db.rows('categories', user.id);
    expect(row).toMatchObject({ name: 'Pets Real', type: 'EXPENSE', is_default: false, user_id: user.id });

    await page.getByRole('button', { name: 'Editar categoria Pets Real' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar categoria' });
    await dialog.getByLabel('Nome').fill('Bichos Real');
    await dialog.getByRole('button', { name: /Salvar/ }).last().click();
    await reload(page);
    await go(page, '/categories');
    await expect(page.getByText('Bichos Real', { exact: true })).toBeVisible();
    expect((await db.rows('categories', user.id))[0].name).toBe('Bichos Real');

    await page.getByRole('button', { name: 'Excluir categoria Bichos Real' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^Excluir/ }).click();
    await expect(page.getByText('Bichos Real', { exact: true })).toHaveCount(0);
    await reload(page);
    await go(page, '/categories');
    await expect(page.getByText('Bichos Real', { exact: true })).toHaveCount(0);
    expect(await db.rows('categories', user.id)).toHaveLength(0);
  });

  test('limite de orcamento em categoria propria persiste e mede o gasto', async ({ app: page, user, db }) => {
    await createCategory(page, 'Delivery Real');
    await go(page, '/budgets');
    await page.getByRole('button', { name: 'Definir limite de Delivery Real' }).click();
    await page.getByLabel('Limite mensal de Delivery Real').fill('400');
    await page.getByRole('button', { name: 'Salvar limite de Delivery Real' }).click();
    await createAccount(page, 'Conta Orc', '1000');
    await createTransaction(page, { amount: '100', description: 'Pizza', category: 'Delivery Real' });
    await reload(page);
    await go(page, '/budgets');
    await expect(page.getByRole('progressbar', { name: /Delivery Real: 25% do limite/ })).toBeVisible();
    expect(Number((await db.rows('categories', user.id))[0].budget_limit)).toBe(400);
  });

  test('categoria padrao nao e excluivel', async ({ app: page }) => {
    await go(page, '/categories');
    await expect(page.getByRole('button', { name: 'Lazer é categoria padrão e não pode ser excluída' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Excluir categoria Lazer' })).toHaveCount(0);
  });

  // BUG-R4: a tela permite editar a categoria padrao, mostra o novo nome, mas nada e gravado (id 'c4' nao e uuid)
  test('editar categoria padrao: a alteracao persiste ou a tela nao oferece a edicao', async ({ app: page }) => {
    test.fail(true, 'BUG-R4: edicao de categoria padrao some apos F5 sem aviso');
    await go(page, '/categories');
    const edit = page.getByRole('button', { name: 'Editar categoria Lazer' });
    await expect(page.getByText('Lazer', { exact: true }).first()).toBeVisible();
    // fix valido alternativo: a tela nao oferece editar categoria padrao
    if ((await edit.count()) === 0) return;
    await edit.click();
    const dialog = page.getByRole('dialog', { name: 'Editar categoria' });
    await dialog.getByLabel('Nome').fill('Diversao Real');
    await dialog.getByRole('button', { name: /Salvar/ }).last().click();
    await expect(page.getByText('Diversao Real', { exact: true })).toBeVisible();
    await reload(page);
    await go(page, '/categories');
    await expect(page.getByText('Diversao Real', { exact: true })).toBeVisible();
  });
});
