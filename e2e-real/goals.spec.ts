import type { Page } from '@playwright/test';
import { test, expect, go, reload } from './fixtures';
import { createAccount, deleteOpenTransaction, expectAccountBalance, openTransaction, selectByText } from './helpers';

async function createGoal(page: Page, name: string, target: string, monthly: string, deadline = '2030-12-31') {
  await go(page, '/goals');
  await page.getByRole('button', { name: /^(Criar meta|Nova meta)$/ }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Nova meta' });
  await dialog.getByLabel('Nome da meta').fill(name);
  await dialog.getByLabel(/Valor alvo/).fill(target);
  await dialog.getByLabel(/Quanto guardar por mês/).fill(monthly);
  await dialog.getByLabel('Prazo').fill(deadline);
  await dialog.getByRole('button', { name: 'Criar meta' }).click();
  await expect(dialog).toBeHidden();
}

const goalCard = (page: Page, name: string) =>
  page.getByRole('main').locator('div').filter({ has: page.getByRole('heading', { name, level: 3 }) }).filter({ has: page.getByRole('progressbar') }).last();

test.describe('Metas (modo real)', () => {
  test('criar, editar e excluir meta persistem apos F5', async ({ app: page, user, db }) => {
    await createGoal(page, 'Viagem Real', '10000', '500');
    await reload(page);
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Viagem Real' })).toBeVisible();
    const [g] = await db.rows('goals', user.id);
    expect(g).toMatchObject({ name: 'Viagem Real' });
    expect([Number(g.target_amount), Number(g.monthly_contribution), Number(g.current_amount)]).toEqual([10000, 500, 0]);

    await page.getByRole('button', { name: 'Editar meta Viagem Real' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar meta' });
    await dialog.getByLabel('Nome da meta').fill('Viagem Lisboa');
    await dialog.getByLabel(/Valor alvo/).fill('12000');
    await dialog.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(dialog).toBeHidden();
    await reload(page);
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Viagem Lisboa' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('12.000,00');
    const [g2] = await db.rows('goals', user.id);
    expect(g2.name).toBe('Viagem Lisboa');
    expect(Number(g2.target_amount)).toBe(12000);

    await page.getByRole('button', { name: 'Excluir meta Viagem Lisboa' }).click();
    await page.getByRole('dialog', { name: 'Excluir meta' }).getByRole('button', { name: 'Excluir meta' }).click();
    await reload(page);
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Crie sua primeira meta' })).toBeVisible();
    expect(await db.rows('goals', user.id)).toHaveLength(0);
  });

  test('aporte: debita a origem, credita o destino, soma na meta e persiste; excluir o aporte devolve', async ({ app: page, user, db }) => {
    await createAccount(page, 'Corrente Meta', '1000');
    await createAccount(page, 'Invest Meta', '0', 'Investimento');
    await createGoal(page, 'Reserva Real', '2000', '100');
    await page.getByRole('button', { name: 'Guardar dinheiro' }).click();
    const dialog = page.getByRole('dialog', { name: 'Guardar em "Reserva Real"' });
    await dialog.getByLabel('Valor do aporte (R$)').fill('500');
    await selectByText(dialog.getByLabel('Debitar de'), 'Corrente Meta');
    await selectByText(dialog.getByLabel('Guardar em'), 'Invest Meta');
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog).toBeHidden();

    await reload(page);
    await go(page, '/goals');
    await expect(goalCard(page, 'Reserva Real')).toContainText('25%');
    await expect(goalCard(page, 'Reserva Real')).toContainText('500,00');
    await expectAccountBalance(page, 'Corrente Meta', '500,00');
    await expectAccountBalance(page, 'Invest Meta', '500,00');
    const [g] = await db.rows('goals', user.id);
    expect(Number(g.current_amount)).toBe(500);
    const [tx] = await db.txs(user.id);
    expect(tx).toMatchObject({ type: 'TRANSFER', goal_id: g.id, status: 'COMPLETED', category_id: 'inv' });
    expect(tx.to_account_id).toBe((await db.account(user.id, 'Invest Meta'))!.id);

    // excluir o aporte devolve a meta e os saldos (tambem apos F5)
    await openTransaction(page, /Investimento em Meta/);
    await deleteOpenTransaction(page);
    await reload(page);
    await go(page, '/goals');
    await expect(goalCard(page, 'Reserva Real')).toContainText('0%');
    await expectAccountBalance(page, 'Corrente Meta', '1.000,00');
    await expectAccountBalance(page, 'Invest Meta', '0,00');
    expect(Number((await db.rows('goals', user.id))[0].current_amount)).toBe(0);
    expect(await db.txs(user.id)).toHaveLength(0);
  });
});
