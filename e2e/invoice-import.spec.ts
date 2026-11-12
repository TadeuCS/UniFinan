import { test, expect, go, auditA11y } from './fixtures';
import { createAccount, createCard, readState } from './helpers';

const PDF = { name: 'fatura.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 fake') };

test.describe('Importar fatura (PDF)', () => {
  test('sem cartao: orienta a cadastrar cartao', async ({ page, errors }) => {
    await go(page, '/import-invoice');
    await expect(page.getByRole('heading', { name: 'Importar fatura', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nenhum cartão cadastrado' })).toBeVisible();
    await auditA11y(page, 'invoice-import');
    expect(errors).toEqual([]);
    await page.getByRole('button', { name: 'Cadastrar cartão' }).click();
    await expect(page).toHaveURL(/#\/new-credit-card$/);
  });

  test('botao voltar retorna', async ({ page }) => {
    await go(page, '/');
    await go(page, '/import-invoice');
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page).not.toHaveURL(/#\/import-invoice/);
  });

  test.describe('com cartao', () => {
    test.beforeEach(async ({ page }) => {
      await createAccount(page, 'Conta Fatura', '1000');
      await createCard(page, 'Cartao Fatura');
      await go(page, '/import-invoice');
    });

    test('passo 1: escolher cartao e arquivo PDF', async ({ page }) => {
      await expect(page.getByText('Passo 1 de 2')).toBeVisible();
      await expect(page.getByRole('main')).toContainText('Cartao Fatura');
      await page.locator('input[type="file"]').setInputFiles(PDF);
      await expect(page.getByRole('main')).toContainText('fatura.pdf');
    });

    test('processar sem chave de IA mostra erro claro, nao quebra e nao cria lancamentos', async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));
      await page.locator('input[type="file"]').setInputFiles(PDF);
      await page.getByRole('button', { name: 'Ler fatura' }).click();
      await expect(page.getByRole('alert')).toContainText('Não conseguimos ler este PDF', { timeout: 20_000 });
      await expect(page.getByRole('alert')).toContainText('Nenhum lançamento foi criado');
      await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
      const st = await readState(page);
      expect(st.transactions ?? []).toHaveLength(0);
      expect(pageErrors).toEqual([]);
    });
  });
});
