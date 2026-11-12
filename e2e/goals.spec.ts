import { test, expect, go, auditA11y } from './fixtures';
import { seedState } from './helpers';

const SEED_GOAL = {
  id: 'g-seed',
  name: 'Viagem E2E',
  targetAmount: 10000,
  currentAmount: 2500,
  monthlyContribution: 500,
  deadline: '2027-12-31T12:00:00.000Z',
  icon: 'flight',
};

test.describe('Metas / Sonhos', () => {
  test('estado vazio carrega sem quebrar a tela', async ({ page, errors }) => {
    test.fixme(true, 'BUG-01: /goals sem metas quebra (ReferenceError: EmptyState is not defined) e a tela fica em branco');
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Sonhos & Metas' })).toBeVisible();
    await expect(page.getByText('Nenhum sonho registrado')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('criar meta pela UI aparece na lista e persiste', async ({ page }) => {
    test.fixme(true, 'BUG-01: sem metas a tela quebra, entao nao ha como criar a primeira meta pela UI');
    await go(page, '/goals');
    await page.getByRole('button', { name: /Novo Sonho/ }).click();
    await page.getByPlaceholder(/./).first().fill('Casa E2E');
    // restante do formulario depende de a tela renderizar
    await expect(page.getByText('Casa E2E')).toBeVisible();
  });

  test('com meta existente a tela renderiza progresso e valores', async ({ page, errors }) => {
    await seedState(page, { goals: [SEED_GOAL] });
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Sonhos & Metas' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Viagem E2E' })).toBeVisible();
    await expect(page.getByText('25%')).toBeVisible();
    await expect(page.getByText(/Guardado: R\$ 2\.500/)).toBeVisible();
    await expect(page.getByText(/Meta: R\$ 10\.000/)).toBeVisible();
    await auditA11y(page, 'goals');
    expect(errors).toEqual([]);
  });

  test('novo sonho: formulario e simulacao (com meta seed para a tela renderizar)', async ({ page }) => {
    await seedState(page, { goals: [SEED_GOAL] });
    await go(page, '/goals');
    await page.getByRole('button', { name: /Novo Sonho/ }).click();
    const modal = page.locator('div.fixed');
    await expect(modal.getByRole('heading').first()).toBeVisible();
    const inputs = modal.locator('input:visible');
    await inputs.nth(0).fill('Carro E2E');
    await inputs.nth(1).fill('12000');
    await inputs.nth(2).fill('1000');
    await inputs.nth(3).fill('2027-12-31');
    await expect(modal.getByText(/você realiza seu sonho em 12 meses/)).toBeVisible();
    await modal.locator('button[type="submit"]').click();
    await expect(page.getByRole('heading', { name: 'Carro E2E' })).toBeVisible();
  });

  test('investir em meta move saldo entre contas e atualiza progresso', async ({ page }) => {
    await seedState(page, {
      goals: [SEED_GOAL],
      accounts: [
        { id: 'c1', name: 'Corrente E2E', balance: 1000, type: 'CHECKING' },
        { id: 'i1', name: 'Invest E2E', balance: 0, type: 'INVESTMENT' },
      ],
    });
    await go(page, '/goals');
    await page.getByRole('button', { name: /Investir/ }).click();
    const modal = page.locator('div.fixed');
    await modal.getByRole('spinbutton').fill('500');
    const selects = modal.locator('select');
    await selects.nth(0).selectOption('c1');
    await selects.nth(1).selectOption('i1');
    await modal.locator('button[type="submit"]').click();
    await expect(page.getByText('30%')).toBeVisible();
  });

  test('sem conta de investimento, orienta o usuario ao investir', async ({ page }) => {
    await seedState(page, { goals: [SEED_GOAL] });
    await go(page, '/goals');
    await page.getByRole('button', { name: /Investir/ }).click();
    await expect(page.getByText(/conta de investimento|poupança/i).first()).toBeVisible();
  });
});
