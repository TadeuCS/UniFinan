import type { Page } from '@playwright/test';
import { test, expect, go, reload, settle, injectSession, waitReady, preparePage } from './fixtures';
import { createAccount, createTransaction, expectAccountBalance, fillAndSubmitTransaction } from './helpers';

/** Simula o banco recusando a gravacao de transacoes (500 no POST /rest/v1/transactions). */
async function failTransactionInserts(page: Page) {
  await page.route(/\/rest\/v1\/transactions(\?|$)/, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"falha simulada"}' })
      : route.fallback(),
  );
}

test.describe('Robustez: falha de gravacao no banco', () => {
  // BUG-R5: o insert da transacao falha, mas o PATCH do saldo da conta vai: apos F5 o saldo cai sem lancamento
  test('falha ao gravar a transacao nao deixa o saldo inconsistente apos F5', async ({ app: page, user, db }) => {
    test.fail(true, 'BUG-R5: saldo debitado no banco sem a transacao correspondente');
    await createAccount(page, 'Conta Falha', '1000');
    await failTransactionInserts(page);
    // sem assert de URL: um fix valido pode manter o usuario no formulario ao falhar
    await go(page, '/new-transaction');
    const insert = page.waitForResponse((r) => r.request().method() === 'POST' && /\/rest\/v1\/transactions(\?|$)/.test(r.url()));
    await fillAndSubmitTransaction(page, { amount: '100', description: 'Nao gravou' });
    // so desliga a falha depois que o insert foi recusado (e espera o resto das gravacoes)
    await insert;
    await settle(page);
    await page.unroute(/\/rest\/v1\/transactions(\?|$)/);
    await reload(page);
    const txs = await db.txs(user.id, 'Nao gravou');
    const balance = await db.balance(user.id, 'Conta Falha');
    test.info().annotations.push({ type: 'robustez', description: `apos F5: ${txs.length} transacao(oes), saldo ${balance}` });
    // regra: saldo = saldo inicial + efeito das transacoes gravadas
    expect(balance).toBe(txs.length ? 900 : 1000);
    await go(page, '/transactions');
    await expect(page.getByRole('button', { name: /Nao gravou/ })).toHaveCount(txs.length);
  });

  // BUG-R6: erros de gravacao so vao para o console; a tela confirma como se tivesse salvo
  test('falha ao gravar avisa o usuario', async ({ app: page }) => {
    test.fail(true, 'BUG-R6: falha de gravacao e silenciosa (sem aviso na tela)');
    await createAccount(page, 'Conta Aviso', '1000');
    await failTransactionInserts(page);
    await go(page, '/new-transaction');
    await fillAndSubmitTransaction(page, { amount: '100', description: 'Sem aviso' });
    const errorText = /erro|falha|não foi possível|tente novamente/i;
    // aceita aviso no DOM (alert/status) ou dialogo nativo (alert())
    const dialog = page.waitForEvent('dialog', { timeout: 5_000 }).then(async (d) => {
      const msg = d.message();
      await d.dismiss();
      if (!errorText.test(msg)) throw new Error(`dialogo sem mensagem de erro: ${msg}`);
    });
    const dom = expect(page.getByRole('alert').or(page.getByRole('status')).filter({ hasText: errorText })).toBeVisible({
      timeout: 5_000,
    });
    // primeiro que confirmar o aviso vence; so falha se os dois falharem
    const settled = await Promise.allSettled([dialog, dom]);
    if (settled.every((r) => r.status === 'rejected')) throw new Error('nenhum aviso de erro (DOM ou dialogo) em 5 s');
  });

  // BUG-R7: o saldo e calculado no navegador e gravado como valor absoluto; a 2a sessao (celular + computador)
  // sobrescreve o lancamento da 1a
  test('duas sessoes abertas: lancamentos de ambas entram no saldo', async ({ app: pageA, user, db, browser }) => {
    test.fail(true, 'BUG-R7: saldo da conta e sobrescrito pela sessao com estado antigo');
    await createAccount(pageA, 'Conta Dupla', '1000');
    await settle(pageA);
    const ctxB = await browser.newContext();
    try {
      const pageB = await ctxB.newPage();
      await preparePage(pageB);
      await injectSession(pageB, user.session);
      await pageB.goto('/');
      await waitReady(pageB);
      // A lanca 100; B (aberto antes, com saldo 1000 em memoria) lanca 50
      await createTransaction(pageA, { amount: '100', description: 'Sessao A' });
      await settle(pageA);
      await createTransaction(pageB, { amount: '50', description: 'Sessao B' });
      await settle(pageB);
      expect(await db.txs(user.id)).toHaveLength(2);
      await reload(pageA);
      await expectAccountBalance(pageA, 'Conta Dupla', '850,00');
      expect(await db.balance(user.id, 'Conta Dupla')).toBe(850);
    } finally {
      await ctxB.close();
    }
  });

  test('saldo exibido antes do F5 bate com o banco depois de varias operacoes', async ({ app: page, user, db }) => {
    await createAccount(page, 'Conta Seq', '1000');
    for (let i = 1; i <= 5; i++) await createTransaction(page, { amount: `${i * 10}`, description: `Seq ${i}` });
    await expectAccountBalance(page, 'Conta Seq', '850,00');
    await reload(page);
    await expectAccountBalance(page, 'Conta Seq', '850,00');
    expect(await db.balance(user.id, 'Conta Seq')).toBe(850);
    expect(await db.txs(user.id, 'Seq')).toHaveLength(5);
  });
});
