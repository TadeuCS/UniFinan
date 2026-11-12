import { test, expect, go, auditA11y } from './fixtures';
import { createAccount } from './helpers';

const PDF = { name: 'fatura.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 fake') };

test.describe('Importar fatura (PDF)', () => {
  test('carrega sem erros', async ({ page, errors }) => {
    await go(page, '/import-invoice');
    await expect(page.getByRole('heading', { name: 'Importar Fatura' })).toBeVisible();
    await expect(page.getByText('Selecione o PDF da sua fatura.')).toBeVisible();
    await expect(page.getByText('Escolher Arquivo')).toBeVisible();
    await auditA11y(page, 'invoice-import');
    expect(errors).toEqual([]);
  });

  test('botao voltar retorna a home', async ({ page }) => {
    await go(page, '/import-invoice');
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page).toHaveURL(/#\/$/);
  });

  test('"Processar Fatura" so aparece depois de escolher arquivo', async ({ page }) => {
    await go(page, '/import-invoice');
    await expect(page.getByRole('button', { name: 'Processar Fatura' })).toHaveCount(0);
    await page.locator('#pdf-upload').setInputFiles(PDF);
    await expect(page.getByText('fatura.pdf')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Processar Fatura' })).toBeVisible();
  });

  test('processar sem chave de IA nao quebra e mostra itens (fallback)', async ({ page, errors }) => {
    await go(page, '/import-invoice');
    await page.locator('#pdf-upload').setInputFiles(PDF);
    await page.getByRole('button', { name: 'Processar Fatura' }).click();
    await expect(page.getByRole('heading', { name: 'Itens Encontrados' })).toBeVisible({ timeout: 20_000 });
    expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
  });

  test('confirmar item cria transacao em uma conta real do usuario', async ({ page }) => {
    test.fixme(true, 'BUG-23 (B9): InvoiceImport grava accountId fixo \'a1\'; saldo da conta real nao muda');
    await createAccount(page, 'Conta Fatura', '1000');
    await go(page, '/import-invoice');
    await page.locator('#pdf-upload').setInputFiles(PDF);
    await page.getByRole('button', { name: 'Processar Fatura' }).click();
    await page.getByRole('button', { name: 'Confirmar transação' }).first().click();
    await go(page, '/transactions');
    await expect(page.getByText('Uber Trip').or(page.getByText('Ifood Burger'))).toBeVisible();
    // a transacao deveria afetar a conta do usuario (accountId esta fixo em "a1")
    await go(page, '/');
    await expect(
      page.getByRole('heading', { level: 2 }).filter({ hasText: /975,00|945,00/ }),
      'BUG-23: InvoiceImport grava accountId fixo "a1" (conta inexistente); saldo nao muda',
    ).toBeVisible();
  });
});
