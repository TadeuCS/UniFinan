import { test, expect, go, auditA11y, auditTouchTargets } from './fixtures';
import { balanceRegion, createAccount, createTransaction, persistenceFixme, readState } from './helpers';

test.describe('Membros', () => {
  test('carrega com o usuario atual e sem erros', async ({ page, errors }) => {
    await go(page, '/members');
    await expect(page.getByRole('heading', { name: 'Membros', level: 2 })).toBeVisible();
    await expect(page.getByRole('main').getByText('Arthur (Admin)').first()).toBeVisible();
    await expect(page.getByRole('main')).toContainText('Administrador');
    await expect(page.getByRole('main').getByRole('button', { name: 'Convidar' })).toBeVisible();
    await auditA11y(page, 'members');
    expect(errors).toEqual([]);
  });

  test('convidar membro: abre dialogo, valida e adiciona', async ({ page }) => {
    await go(page, '/members');
    await page.getByRole('main').getByRole('button', { name: 'Convidar' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Nome').fill('Maria E2E');
    await dialog.getByLabel(/E-?mail/i).fill('maria@example.com');
    await dialog.getByRole('button', { name: /Salvar|Convidar|Gerar/ }).last().click();
    await expect(page.getByRole('main').getByText('Maria E2E').first()).toBeVisible();
  });
});

test.describe('Categorias', () => {
  test('carrega abas Despesas e Receitas', async ({ page, errors }) => {
    await go(page, '/categories');
    await expect(page.getByRole('heading', { name: 'Categorias', level: 2 })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Despesas/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Receitas/ })).toBeVisible();
    await expect(page.getByText('Alimentação', { exact: true })).toBeVisible();
    await auditA11y(page, 'categories');
    await auditTouchTargets(page, 'categories');
    expect(errors).toEqual([]);
  });

  test('criar categoria de despesa aparece na lista e no formulario de transacao', async ({ page }) => {
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Nova categoria' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Cat E2E');
    await dialog.getByRole('button', { name: /Salvar|Criar/ }).last().click();
    await expect(page.getByText('Cat E2E', { exact: true })).toBeVisible();
    await go(page, '/new-transaction');
    await expect(page.getByRole('button', { name: 'Cat E2E', exact: true })).toBeVisible();
  });

  test('criar categoria de receita (escolher tipo)', async ({ page }) => {
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Nova categoria' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Rec E2E');
    await dialog.getByRole('button', { name: 'Receita', exact: true }).or(dialog.getByRole('radio', { name: 'Receita' })).click();
    await dialog.getByRole('button', { name: /Salvar|Criar/ }).last().click();
    await page.getByRole('tab', { name: /Receitas/ }).click();
    await expect(page.getByText('Rec E2E', { exact: true })).toBeVisible();
  });

  test('editar categoria: renomear', async ({ page }) => {
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Editar categoria Lazer' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Diversao E2E');
    await dialog.getByRole('button', { name: /Salvar/ }).last().click();
    await expect(page.getByText('Diversao E2E', { exact: true })).toBeVisible();
    await expect(page.getByText('Lazer', { exact: true })).toHaveCount(0);
  });

  test('excluir categoria sem lancamentos pede confirmacao e remove', async ({ page }) => {
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Excluir categoria Lazer' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByText('Lazer', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Excluir categoria Lazer' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^Excluir/ }).click();
    await expect(page.getByText('Lazer', { exact: true })).toHaveCount(0);
  });

  test('excluir categoria com lancamentos e bloqueado ou exige destino', async ({ page }) => {
    await createAccount(page, 'Conta Cat', '500');
    await createTransaction(page, { amount: '10', description: 'Usa categoria', category: 'Lazer' });
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Excluir categoria Lazer' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(/lançamento/i);
  });

  test('categoria persiste apos reload', async ({ page }) => {
    persistenceFixme(test);
    await go(page, '/categories');
    await page.getByRole('button', { name: 'Nova categoria' }).click();
    await page.getByRole('dialog').getByLabel('Nome').fill('Persist E2E');
    await page.getByRole('dialog').getByRole('button', { name: /Salvar|Criar/ }).last().click();
    await page.reload();
    await go(page, '/categories');
    await expect(page.getByText('Persist E2E', { exact: true })).toBeVisible();
  });
});

test.describe('Orcamentos', () => {
  test('carrega resumo e limites por categoria', async ({ page, errors }) => {
    await go(page, '/budgets');
    await expect(page.getByRole('heading', { name: 'Orçamentos', level: 2 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Com limite' })).toContainText('Limite R$ 1.500,00');
    await expect(page.getByRole('button', { name: 'Editar limite de Alimentação' })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: /Alimentação: 0% do limite/ })).toBeVisible();
    await auditA11y(page, 'budgets');
    await auditTouchTargets(page, 'budgets');
    expect(errors).toEqual([]);
  });

  test('editar limite de orcamento atualiza o valor', async ({ page }) => {
    await go(page, '/budgets');
    await page.getByRole('button', { name: 'Editar limite de Lazer' }).click();
    const ctl = page.getByRole('dialog').or(page.getByRole('main'));
    await ctl.getByRole('spinbutton').fill('777');
    await ctl.getByRole('button', { name: /Salvar|Confirmar/ }).click();
    await expect(page.getByRole('region', { name: 'Com limite' })).toContainText('Limite R$ 777,00');
  });

  test('limite de orcamento persiste no estado (e apos reload no build)', async ({ page }) => {
    await go(page, '/budgets');
    await page.getByRole('button', { name: 'Editar limite de Lazer' }).click();
    const ctl = page.getByRole('dialog').or(page.getByRole('main'));
    await ctl.getByRole('spinbutton').fill('888');
    await ctl.getByRole('button', { name: /Salvar|Confirmar/ }).click();
    const st = await readState(page);
    expect(st.categories.find((c: { name: string }) => c.name === 'Lazer').budgetLimit).toBe(888);
  });

  test('gasto na categoria aparece no orcamento e no dashboard', async ({ page }) => {
    await createAccount(page, 'Conta Orc', '5000');
    await createTransaction(page, { amount: '750', description: 'Mercado Orc', category: 'Alimentação' });
    await go(page, '/budgets');
    await expect(page.getByRole('progressbar', { name: /Alimentação: 50% do limite/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Com limite' })).toContainText('R$ 750,00 gasto');
  });
});

test.describe('Relatorios', () => {
  test('carrega sem erros com filtros e estado vazio', async ({ page, errors }) => {
    await go(page, '/reports');
    await expect(page.getByRole('heading', { name: 'Relatórios', level: 2 })).toBeVisible();
    await expect(page.getByLabel('Mês')).toBeVisible();
    await expect(page.getByLabel('Ano')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Sem lançamentos efetivados/ })).toBeVisible();
    await auditA11y(page, 'reports');
    expect(errors).toEqual([]);
  });

  test('seletor de ano inclui o ano corrente e o seleciona por padrao', async ({ page }) => {
    await go(page, '/reports');
    const year = String(new Date().getFullYear());
    await expect(page.getByLabel('Ano')).toHaveValue(year);
  });

  test('transacao do mes corrente aparece nos totais', async ({ page }) => {
    await createAccount(page, 'Conta Rel', '1000');
    await createTransaction(page, { type: 'Receita', amount: '400', description: 'Rel receita' });
    await go(page, '/reports');
    await expect(page.getByRole('main')).toContainText('400,00');
  });
});

test.describe('Configuracoes', () => {
  test('carrega com secoes principais', async ({ page, errors }) => {
    await go(page, '/settings');
    await expect(page.getByRole('heading', { name: 'Configurações', level: 2 })).toBeVisible();
    for (const n of ['Aparência', 'Privacidade e idioma', 'Notificações', 'Integrações']) {
      await expect(page.getByRole('region', { name: n })).toBeVisible();
    }
    await auditA11y(page, 'settings');
    await auditTouchTargets(page, 'settings');
    expect(errors).toEqual([]);
  });

  test('tema: Escuro aplica .dark e Claro remove', async ({ page }) => {
    await go(page, '/settings');
    const html = page.locator('html');
    await page.getByRole('button', { name: 'Escuro', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Claro', exact: true }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test('tema escolhido nas Configuracoes e o mesmo do botao do header', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('button', { name: 'Escuro', exact: true }).click();
    await go(page, '/');
    await expect(page.getByRole('button', { name: 'Ativar tema claro' })).toBeVisible();
  });

  test('switch Ocultar valores tem nome acessivel e mascara o dashboard', async ({ page }) => {
    await createAccount(page, 'Conta Cfg', '777');
    await go(page, '/settings');
    await page.getByRole('switch', { name: 'Ocultar valores' }).click();
    await go(page, '/');
    await expect(page.locator('main')).not.toContainText('777,00');
    await expect(balanceRegion(page)).toBeVisible();
  });

  test('idioma: trocar para English altera os textos e volta', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', level: 2 })).toBeVisible();
    await page.getByRole('button', { name: 'Português' }).click();
    await expect(page.getByRole('heading', { name: 'Configurações', level: 2 })).toBeVisible();
  });

  test('switches de notificacao tem nome acessivel', async ({ page }) => {
    await go(page, '/settings');
    for (const n of ['Lembrete diário', 'Resumo semanal', 'Vencimento de fatura']) {
      await expect(page.getByRole('switch', { name: n })).toBeVisible();
    }
  });

  test('"Personalizar Home" abre o dialogo de layout', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('button', { name: /Personalizar Home/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('"Sair da conta" leva ao login', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('button', { name: 'Sair da conta' }).first().click();
    const dialog = page.getByRole('dialog');
    if (await dialog.isVisible().catch(() => false)) await dialog.getByRole('button', { name: /^Sair/ }).click();
    await expect(page).toHaveURL(/#\/login/);
  });
});
