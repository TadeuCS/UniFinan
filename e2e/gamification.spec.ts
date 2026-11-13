import { test, expect, go, auditA11y } from './fixtures';
import { createAccount, createTransaction } from './helpers';

test.describe('Gamificacao (Conquistas)', () => {
  test('carrega nivel, pontos, sequencia e conquistas sem erros', async ({ page, errors }) => {
    await go(page, '/gamification');
    await expect(page.getByRole('heading', { name: 'Conquistas', level: 2 })).toBeVisible();
    await expect(page.getByText('Nível 1', { exact: true })).toBeVisible();
    await expect(page.getByText('0 pontos no total')).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Progresso para o nível 2' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Recompensa da semana' })).toBeVisible();
    for (const t of ['Primeiro Passo', 'Economista Jr', 'Mestre do Orçamento']) {
      await expect(page.getByText(t, { exact: true })).toBeVisible();
    }
    await expect(page.getByText('0 de 3')).toBeVisible();
    await auditA11y(page, 'gamification');
    expect(errors).toEqual([]);
  });

  test('"Sugerir recompensa" sem chave de IA nao quebra e volta ao estado normal', async ({ page }) => {
    await go(page, '/gamification');
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.getByRole('button', { name: 'Sugerir recompensa' }).click();
    await expect(page.getByRole('button', { name: 'Sugerir recompensa' })).toBeVisible({ timeout: 20_000 });
    expect(pageErrors).toEqual([]);
  });

  test('registrar a primeira despesa soma pontos e desbloqueia "Primeiro Passo"', async ({ page }) => {
    await createAccount(page, 'Conta Pontos', '100');
    await createTransaction(page, { amount: '10', description: 'Primeira E2E' });
    await go(page, '/gamification');
    await expect(page.getByText(/^[1-9]\d* pontos no total$/)).toBeVisible();
    const item = page.getByRole('listitem').filter({ hasText: 'Primeiro Passo' });
    await expect(item).not.toContainText('Bloqueada');
  });

  test('nivel e pontos do header/sidebar batem com a tela de conquistas', async ({ page }) => {
    await createAccount(page, 'Conta Pontos', '100');
    await createTransaction(page, { amount: '10', description: 'Pontos E2E' });
    await go(page, '/gamification');
    const pts = (await page.getByText(/pontos no total$/).textContent())!.match(/(\d+)/)![1];
    await go(page, '/');
    await expect(page.getByRole('main').getByRole('link', { name: /Nível 1/ })).toContainText(`${pts} pontos`);
  });
});
