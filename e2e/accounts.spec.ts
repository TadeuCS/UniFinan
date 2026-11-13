import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { createAccount, createCard, createTransaction, fillAndSubmitTransaction, persistenceFixme, readState, seedState } from './helpers';

test.describe('Contas', () => {
  test('lista vazia: estado vazio orienta e leva ao cadastro', async ({ page, errors }) => {
    await go(page, '/accounts');
    await expect(page.getByRole('heading', { name: 'Contas', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nenhuma conta ainda' })).toBeVisible();
    await auditA11y(page, 'accounts');
    expect(errors).toEqual([]);
    await page.getByRole('button', { name: 'Cadastrar primeira conta' }).click();
    await expect(page).toHaveURL(/#\/new-account$/);
  });

  test('formulario de nova conta carrega, com labels e alvos de toque', async ({ page, errors }) => {
    await go(page, '/new-account');
    await expect(page.getByRole('heading', { name: 'Nova conta' })).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: 'Tipo de conta' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nubank' })).toBeVisible();
    await expect(page.getByLabel('Nome da conta')).toBeVisible();
    await expect(page.getByLabel(/Saldo inicial/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Criar conta' })).toBeVisible();
    await auditA11y(page, 'account-form');
    await auditTouchTargets(page, 'account-form');
    expect(errors).toEqual([]);
  });

  test('nao cria conta sem nome', async ({ page }) => {
    await go(page, '/new-account');
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL(/#\/new-account$/);
    await expect(page.getByText('Informe o nome da conta.')).toBeVisible();
  });

  test('criar conta: aparece na lista, no total e no dashboard', async ({ page }) => {
    await createAccount(page, 'Nubank E2E', '2500', 'Poupança');
    const link = page.getByRole('link', { name: /Nubank E2E/ });
    await expect(link).toContainText('Poupança');
    await expect(link).toContainText('2.500,00');
    await expect(page.getByText(/(Saldo|Patrimônio) total em contas/).locator('..')).toContainText('2.500,00');
    await go(page, '/');
    await expect(page.getByRole('region', { name: 'Contas' }).getByRole('link', { name: /Nubank E2E/ })).toBeVisible();
  });

  test('conta criada persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await createAccount(page, 'Persist Conta', '10');
    await page.reload();
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Persist Conta/ })).toBeVisible();
  });

  test('detalhe da conta: saldo, acoes e extrato da conta', async ({ page }) => {
    await createAccount(page, 'Detalhe E2E', '1000');
    await createTransaction(page, { amount: '100', description: 'Compra Detalhe' });
    await go(page, '/accounts');
    await page.getByRole('link', { name: /Detalhe E2E/ }).click();
    await expect(page).toHaveURL(/#\/edit-account\/.+/);
    await expect(page.getByRole('heading', { name: 'Detalhe E2E' })).toBeVisible();
    await expect(page.getByText('R$ 900,00').first()).toBeVisible();
    const actions = page.getByRole('navigation', { name: 'Ações da conta' });
    for (const n of ['Depositar', 'Transferir', 'Editar']) await expect(actions.getByRole('button', { name: n })).toBeVisible();
    await expect(page.getByText('Compra Detalhe')).toBeVisible();
  });

  test('editar conta: renomear', async ({ page }) => {
    await createAccount(page, 'Editar E2E', '100');
    await page.getByRole('link', { name: /Editar E2E/ }).click();
    await page.getByRole('navigation', { name: 'Ações da conta' }).getByRole('button', { name: 'Editar' }).click();
    await page.getByLabel('Nome da conta').fill('Renomeada E2E');
    await page.getByRole('button', { name: /Salvar/ }).click();
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Renomeada E2E/ })).toBeVisible();
  });

  test('depositar abre a receita com a conta pre-selecionada e credita o saldo', async ({ page }) => {
    await createAccount(page, 'Deposito E2E', '100');
    await createAccount(page, 'Outra E2E', '0');
    await page.getByRole('link', { name: /Deposito E2E/ }).click();
    await page.getByRole('button', { name: 'Depositar' }).click();
    await expect(page).toHaveURL(/new-transaction\?type=INCOME&accountId=/);
    await expect(page.getByLabel('Conta ou cartão')).toHaveValue(/.+/);
    await expect(page.getByLabel('Conta ou cartão').locator('option:checked')).toHaveText(/Deposito E2E/);
    await fillAndSubmitTransaction(page, { type: 'Receita', amount: '50', description: 'Deposito' });
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Deposito E2E/ })).toContainText('150,00');
    await expect(page.getByRole('link', { name: /Outra E2E/ })).toContainText('0,00');
  });

  test('transferir abre a transferencia com a origem pre-selecionada', async ({ page }) => {
    await createAccount(page, 'De E2E', '500');
    await createAccount(page, 'Para E2E', '0');
    await page.getByRole('link', { name: /De E2E/ }).click();
    await page.getByRole('button', { name: 'Transferir' }).click();
    await expect(page).toHaveURL(/new-transaction\?type=TRANSFER&accountId=/);
    await expect(page.getByRole('button', { name: 'Salvar transferência' })).toBeVisible();
    await expect(page.getByLabel('Conta de origem').locator('option:checked')).toHaveText(/De E2E/);
    await page.getByLabel('Valor').fill('120');
    await page.getByRole('button', { name: 'Salvar transferência' }).click();
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /De E2E/ })).toContainText('380,00');
    await expect(page.getByRole('link', { name: /Para E2E/ })).toContainText('120,00');
  });

  test('ajuste de saldo (editar) nao gera pontos de gamificacao', async ({ page }) => {
    const points = async () => (await readState(page)).gamification?.totalPoints ?? 0;
    await createAccount(page, 'Pontos E2E', '100');
    // controle positivo: uma transacao normal vale +10 (se isto falhar, o teste nao mede nada)
    const p0 = await points();
    await createTransaction(page, { amount: '5', description: 'Controle pontos' });
    await expect.poll(points).toBe(p0 + 10);

    const before = await points();
    await go(page, '/accounts');
    await page.getByRole('link', { name: /Pontos E2E/ }).click();
    await page.getByRole('navigation', { name: 'Ações da conta' }).getByRole('button', { name: 'Editar' }).click();
    await page.getByLabel(/Saldo/).fill('900');
    await page.getByRole('button', { name: /Salvar/ }).click();
    // espera o novo saldo na UI antes de ler o estado
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Pontos E2E/ })).toContainText('900,00');
    const adjusted = (await readState(page)).accounts.find((a: { name: string }) => a.name === 'Pontos E2E');
    expect(adjusted.balance).toBe(900);
    expect(await points()).toBe(before);
  });

  test('excluir conta pede confirmacao e remove', async ({ page }) => {
    await createAccount(page, 'Excluir E2E', '100');
    await page.getByRole('link', { name: /Excluir E2E/ }).click();
    await page.getByRole('navigation', { name: 'Ações da conta' }).getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('button', { name: /Excluir conta/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: /Excluir conta/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^Excluir/ }).click();
    await expect(page).not.toHaveURL(/#\/edit-account\//);
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Excluir E2E/ })).toHaveCount(0);
  });

  test('excluir conta com cartao vinculado e bloqueado', async ({ page }) => {
    await createAccount(page, 'Vinculada E2E', '100');
    await createCard(page, 'Cartao Vinculado');
    await go(page, '/accounts');
    await page.getByRole('link', { name: /Vinculada E2E/ }).click();
    await page.getByRole('navigation', { name: 'Ações da conta' }).getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('button', { name: /Excluir conta/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(/cartão|cartao/i);
    await expect(dialog.getByRole('button', { name: /^Excluir/ })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Vinculada E2E/ })).toBeVisible();
  });

  test('conta inexistente em /edit-account/:id volta para a lista ou home', async ({ page }) => {
    await go(page, '/edit-account/nao-existe');
    await expect(page).toHaveURL(/#\/(accounts)?$/);
  });

  test('ocultar valores mascara saldos em /accounts', async ({ page }) => {
    await createAccount(page, 'Oculta E2E', '4321');
    await page.getByRole('button', { name: 'Ocultar valores' }).click();
    await expect(page.getByRole('main')).not.toContainText('4.321,00');
    await page.getByRole('button', { name: 'Mostrar valores' }).click();
    await expect(page.getByRole('main')).toContainText('4.321,00');
  });

  test('contas seed: lista e total (cartoes nao entram)', async ({ page }) => {
    await seedState(page, {
      accounts: [
        { id: 'sa1', name: 'Seed Um', balance: 1000, type: 'CHECKING' },
        { id: 'sa2', name: 'Seed Dois', balance: 500, type: 'SAVINGS' },
      ],
    });
    await go(page, '/accounts');
    await expect(page.getByRole('link', { name: /Seed Um/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Seed Dois/ })).toBeVisible();
    // confere o valor, nao o rotulo do titulo (BUG-27: o rotulo vai mudar)
    await expect(page.getByRole('main')).toContainText('1.500,00');
  });
});
