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

test.describe('Metas', () => {
  test('estado vazio carrega sem quebrar a tela e oferece criar meta', async ({ page, errors }) => {
    await go(page, '/goals');
    await expect(page.getByRole('heading', { name: 'Metas', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Crie sua primeira meta' })).toBeVisible();
    await auditA11y(page, 'goals-empty');
    expect(errors).toEqual([]);
  });

  test('criar a primeira meta pela UI (sem seed) aparece na lista', async ({ page }) => {
    await go(page, '/goals');
    await page.getByRole('button', { name: 'Criar meta' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nova meta' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Nome da meta').fill('Casa E2E');
    await dialog.getByLabel(/Valor alvo/).fill('50000');
    await dialog.getByLabel(/Quanto guardar por mês/).fill('1000');
    await dialog.getByLabel('Prazo').fill('2030-12-31');
    await dialog.getByRole('button', { name: 'Criar meta' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Casa E2E').first()).toBeVisible();
  });

  test('dialogo "Nova meta" valida campos obrigatorios e fecha com Esc', async ({ page }) => {
    await go(page, '/goals');
    await page.getByRole('button', { name: 'Criar meta' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nova meta' });
    await dialog.getByRole('button', { name: 'Criar meta' }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('com meta existente a tela renderiza progresso e valores', async ({ page, errors }) => {
    await seedState(page, { goals: [SEED_GOAL] });
    await go(page, '/goals');
    await expect(page.getByText('Viagem E2E').first()).toBeVisible();
    await expect(page.getByRole('main')).toContainText('25%');
    await expect(page.getByRole('main')).toContainText('2.500');
    await expect(page.getByRole('main')).toContainText('10.000');
    await auditA11y(page, 'goals');
    expect(errors).toEqual([]);
  });

  test('aporte em meta debita a conta de origem, credita o destino e atualiza o progresso', async ({ page }) => {
    await seedState(page, {
      goals: [SEED_GOAL],
      accounts: [
        { id: 'c1', name: 'Corrente E2E', balance: 1000, type: 'CHECKING' },
        { id: 'i1', name: 'Invest E2E', balance: 0, type: 'INVESTMENT' },
      ],
    });
    await go(page, '/goals');
    await page.getByRole('button', { name: /Aportar|Investir|Guardar/ }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('spinbutton').first().fill('500');
    await dialog.getByRole('combobox').nth(0).selectOption('c1');
    await dialog.getByRole('combobox').nth(1).selectOption('i1');
    await dialog.getByRole('button', { name: /Aportar|Investir|Guardar|Confirmar/ }).last().click();
    await expect(page.getByRole('main')).toContainText('30%');
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Corrente E2E/ })).toContainText('500,00');
    await expect(page.getByRole('link', { name: /Invest E2E/ })).toContainText('500,00');
  });

  test('sem conta de investimento/poupanca, orienta o usuario ao aportar', async ({ page }) => {
    await seedState(page, { goals: [SEED_GOAL] });
    await go(page, '/goals');
    await page.getByRole('button', { name: /Aportar|Investir|Guardar/ }).first().click();
    await expect(page.getByRole('dialog')).toContainText(/investimento|poupança/i);
  });
});
