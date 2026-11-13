import { test, expect, go, auditA11y } from './fixtures';
import { seedState } from './helpers';

const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();

test.describe('Notificacoes', () => {
  test('estado vazio carrega sem erros', async ({ page, errors }) => {
    await go(page, '/notifications');
    await expect(page.getByRole('heading', { name: 'Notificações', level: 1 })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Filtro' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nenhuma notificação' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Marcar todas como lidas' })).toBeDisabled();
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

    test('lista e filtra por nao lidas', async ({ page }) => {
      await go(page, '/notifications');
      await expect(page.getByText('Alerta Recente')).toBeVisible();
      await expect(page.getByText('Dica Antiga')).toBeVisible();
      await page.getByRole('button', { name: /Não lidas/ }).click();
      await expect(page.getByText('Alerta Recente')).toBeVisible();
      await expect(page.getByText('Dica Antiga')).toHaveCount(0);
      await page.getByRole('button', { name: 'Todas', exact: true }).click();
      await expect(page.getByText('Dica Antiga')).toBeVisible();
    });

    test('marcar todas como lidas zera o contador e some do filtro', async ({ page }) => {
      await go(page, '/notifications');
      await expect(page.getByRole('button', { name: 'Não lidas (1)' })).toBeVisible();
      await page.getByRole('button', { name: 'Marcar todas como lidas' }).click();
      await expect(page.getByRole('button', { name: 'Não lidas (0)' })).toBeVisible();
    });

    test('botao "Marcar como lida" da notificacao marca como lida', async ({ page }) => {
      await go(page, '/notifications');
      await page.getByRole('button', { name: /Marcar como lida/ }).first().click();
      await expect(page.getByRole('button', { name: 'Não lidas (0)' })).toBeVisible();
    });

    test('sino do header informa nao lidas no nome acessivel e atualiza', async ({ page }) => {
      await go(page, '/');
      await expect(page.getByRole('banner').getByRole('link', { name: 'Notificações, 1 não lida' })).toBeVisible();
      await go(page, '/notifications');
      await page.getByRole('button', { name: 'Marcar todas como lidas' }).click();
      await go(page, '/');
      await expect(page.getByRole('banner').getByRole('link', { name: 'Notificações', exact: true })).toBeVisible();
    });
  });

  test('botao voltar leva ao dashboard', async ({ page }) => {
    await go(page, '/');
    await go(page, '/notifications');
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page).toHaveURL(/#\/$/);
  });
});
