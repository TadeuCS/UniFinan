import { expect, go } from './fixtures';
import type { Locator, Page } from '@playwright/test';

/**
 * Semeia o estado do app (localStorage `finance_app_state_v4`) antes do primeiro load do teste.
 *
 * `guardEarlyWrites` (padrao false): ignora gravacoes dessa chave nos 2s iniciais. Ligue SO se o teste
 * precisa do seed intacto no dev server, onde o React.StrictMode monta o AppProvider 2x e o efeito de
 * persistencia sobrescreve o seed com o estado inicial (BUG-25). Efeito colateral: MASCARA o BUG-25 e
 * descarta qualquer gravacao legitima do app nesse intervalo. Nao use em teste que valida persistencia.
 */
export async function seedState(page: Page, partial: Record<string, unknown>, opts: { guardEarlyWrites?: boolean } = {}) {
  await page.addInitScript(
    ({ data, guard }) => {
      if (sessionStorage.getItem('__e2e_seeded')) return;
      sessionStorage.setItem('__e2e_seeded', '1');
      const KEY = 'finance_app_state_v4';
      localStorage.setItem(KEY, JSON.stringify(data));
      if (!guard) return;
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === KEY && performance.now() < 2000) return;
        return orig.call(this, k, v);
      };
    },
    { data: partial, guard: !!opts.guardEarlyWrites },
  );
}

/** Persistencia em localStorage so e confiavel no build de producao se o BUG-25 ainda estiver aberto. */
export const persistenceFixme = (test: { fixme: (cond: boolean, desc: string) => void }) =>
  test.fixme(
    !process.env.E2E_BUILD,
    'BUG-25: no dev server (StrictMode) o estado do modo demo e sobrescrito no reload. Rode com E2E_BUILD=1 (build de producao) para validar',
  );

/** Cria uma conta pela UI (/new-account). Termina em /accounts. */
export async function createAccount(page: Page, name: string, balance: string, type?: 'Poupança' | 'Investimento' | 'Dinheiro') {
  await go(page, '/new-account');
  if (type) await page.getByRole('radio', { name: type }).check({ force: true });
  await page.getByLabel('Nome da conta').fill(name);
  await page.getByLabel(/Saldo inicial/).fill(balance);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/#\/accounts$/);
}

/** Cria um cartao pela UI. Requer conta corrente/poupanca. Termina em /cards. */
export async function createCard(page: Page, name: string, limit = '3000') {
  await go(page, '/new-credit-card');
  await page.getByLabel('Apelido do cartão').fill(name);
  await page.getByLabel(/Limite total/).fill(limit);
  await page.getByRole('button', { name: 'Cadastrar cartão' }).click();
  await expect(page).toHaveURL(/#\/cards$/);
}

type TxOpts = {
  type?: 'Despesa' | 'Receita';
  amount: string;
  description: string;
  category?: string;
  date?: string;
  /** texto (parcial) da opcao do select "Conta ou cartao" */
  from?: string;
};

/** Preenche e envia o formulario de transacao (sem navegar antes). */
export async function fillAndSubmitTransaction(page: Page, o: TxOpts) {
  if (o.type === 'Receita') await page.getByRole('button', { name: 'Receita', exact: true }).click();
  await page.getByLabel('Valor').fill(o.amount);
  await page.getByLabel('Descrição').fill(o.description);
  const category = o.category ?? (o.type === 'Receita' ? 'Salário' : 'Alimentação');
  await page.getByRole('button', { name: category, exact: true }).click();
  if (o.date) await page.getByLabel('Data').fill(o.date);
  if (o.from) await selectByText(page.getByLabel('Conta ou cartão'), o.from);
  await page.getByRole('button', { name: /^Salvar (despesa|receita)$/ }).click();
}

/** Cria uma transacao pela UI (/new-transaction). Requer ao menos uma conta. Termina no dashboard. */
export async function createTransaction(page: Page, o: TxOpts) {
  await go(page, '/new-transaction');
  await fillAndSubmitTransaction(page, o);
  await expect(page).toHaveURL(/#\/$/);
}

/** Regiao "Saldo do mes" do dashboard. */
export const balanceRegion = (page: Page) => page.getByRole('region', { name: 'Saldo do mês' });

/** Seleciona a opcao de um <select> cujo texto contem `text`. */
export async function selectByText(select: Locator, text: string) {
  const value = await select.locator('option', { hasText: text }).first().getAttribute('value');
  await select.selectOption({ value: value ?? '' });
}

/** Le o estado persistido (modo demo). */
export async function readState(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('finance_app_state_v4') || '{}'));
}
