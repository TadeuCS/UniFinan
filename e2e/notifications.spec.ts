import { test, expect, go, auditA11y } from './fixtures';
import { seedState } from './helpers';

const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();

test.describe('Notificacoes', () => {
  test('estado vazio carrega sem erros', async ({ page, errors }) => {
    await go(page, '/notifications');
    await expect(page.getByRole('heading', { name: 'Notificações' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Todas' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Não lidas' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Últimos 7 dias' })).toBeVisible();
    await expect(page.getByText('Nenhuma notificação encontrada.')).toBeVisible();
    await auditA11y(page, 'notifications');
    expect(errors).toEqual([]);
  });

  test.describe('com notificacoes', () => {
    test.beforeEach(async ({ page }) => {
      await seedState(page, {
        notifications: [
          { id: 'n1', type: 'ALERT', title: 'Alerta Recente', message: 'Orcamento estourado', date: daysAgo(1), read: false },
          { id: 'n2', type: 'TIPS', title: 'Dica Antiga', message: 'Guarde mais', date: daysAgo(30), read: true },
        ],
      });
    });

    test('lista, filtra por nao lidas e ultimos 7 dias', async ({ page }) => {
      await go(page, '/notifications');
      await expect(page.getByText('Alerta Recente')).toBeVisible();
      await expect(page.getByText('Dica Antiga')).toBeVisible();
      await page.getByRole('button', { name: 'Não lidas' }).click();
      await expect(page.getByText('Alerta Recente')).toBeVisible();
      await expect(page.getByText('Dica Antiga')).toHaveCount(0);
      await page.getByRole('button', { name: 'Últimos 7 dias' }).click();
      await expect(page.getByText('Dica Antiga')).toHaveCount(0);
      await page.getByRole('button', { name: 'Todas' }).click();
      await expect(page.getByText('Dica Antiga')).toBeVisible();
    });

    test('clicar marca como lida e remove da aba Nao lidas', async ({ page }) => {
      await go(page, '/notifications');
      await page.getByText('Alerta Recente').click();
      await page.getByRole('button', { name: 'Não lidas' }).click();
      await expect(page.getByText('Alerta Recente')).toHaveCount(0);
    });

    test('indicador de nao lida aparece no sino do header e some depois de ler', async ({ page }) => {
      await go(page, '/');
      const bell = page.locator('a[href="#/notifications"]');
      await expect(bell.locator('span.bg-red-500')).toBeVisible();
      await go(page, '/notifications');
      await page.getByText('Alerta Recente').click();
      await go(page, '/');
      await expect(bell.locator('span.bg-red-500')).toHaveCount(0);
    });

    test('sino tem nome acessivel', async ({ page }) => {
      test.fixme(true, 'BUG-22: link do sino sem nome acessivel');
      await go(page, '/');
      const bell = page.locator('a[href="#/notifications"]');
      const label = (await bell.getAttribute('aria-label')) ?? '';
      expect(label, 'BUG-22: link do sino sem aria-label (nome vem so do texto da fonte de icones)').not.toBe('');
    });
  });

  test('botao voltar leva ao dashboard', async ({ page }) => {
    await go(page, '/notifications');
    await page.getByRole('button', { name: 'arrow_back' }).click();
    await expect(page).toHaveURL(/#\/$/);
  });
});
