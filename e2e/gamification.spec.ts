import { test, expect, go, auditA11y } from './fixtures';

test.describe('Gamificacao', () => {
  test('carrega nivel, pontos e conquistas sem erros', async ({ page, errors }) => {
    await go(page, '/gamification');
    await expect(page.getByRole('heading', { name: 'Conquistas do Casal' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nível 1' })).toBeVisible();
    await expect(page.getByText('0 Pontos Totais')).toBeVisible();
    await expect(page.getByText('Faltam 1000 pontos para o próximo nível')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recompensa da Semana' })).toBeVisible();
    for (const t of ['Primeiro Passo', 'Economista Jr', 'Mestre do Orçamento']) {
      await expect(page.getByRole('heading', { name: t })).toBeVisible();
    }
    await auditA11y(page, 'gamification');
    expect(errors).toEqual([]);
  });

  test('"Sugerir Recompensa" sem chave de IA nao quebra e da feedback', async ({ page }) => {
    await go(page, '/gamification');
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.getByRole('button', { name: 'Sugerir Recompensa' }).click();
    // volta ao estado normal (nao fica preso em "Analisando Finanças...")
    await expect(page.getByRole('button', { name: 'Sugerir Recompensa' })).toBeVisible({ timeout: 20_000 });
    expect(pageErrors).toEqual([]);
  });
});
