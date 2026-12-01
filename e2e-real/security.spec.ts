import { createClient } from '@supabase/supabase-js';
import { test, expect, go, createUser, deleteUser, injectSession, waitReady, preparePage, SB } from './fixtures';
import { accountLink, createAccount, createTransaction } from './helpers';

test.describe('Seguranca (RLS) no modo real', () => {
  test('usuario B nao ve nem altera dados do usuario A (tela e API)', async ({ app: pageA, user: userA, db, browser }) => {
    await createAccount(pageA, 'Conta Secreta A', '9999');
    await createTransaction(pageA, { amount: '123.45', description: 'Gasto secreto A' });
    await expect.poll(async () => (await db.txs(userA.id)).length).toBe(1);
    const accA = (await db.account(userA.id, 'Conta Secreta A'))!;

    const userB = await createUser('b');
    const ctxB = await browser.newContext();
    try {
      // tela: B ve o app vazio
      const pageB = await ctxB.newPage();
      await preparePage(pageB);
      await injectSession(pageB, userB.session);
      await pageB.goto('/');
      await waitReady(pageB);
      await go(pageB, '/accounts');
      await expect(pageB.getByRole('heading', { name: 'Nenhuma conta ainda' })).toBeVisible();
      await expect(accountLink(pageB, 'Conta Secreta A')).toHaveCount(0);
      await go(pageB, '/transactions');
      await expect(pageB.getByText('Gasto secreto A')).toHaveCount(0);

      // API com anon key + token do B
      const asB = createClient(SB.apiUrl, SB.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${userB.session.access_token}` } },
      });
      expect((await asB.from('accounts').select('*').eq('id', accA.id)).data).toEqual([]);
      expect((await asB.from('transactions').select('*').eq('user_id', userA.id)).data).toEqual([]);
      const upd = await asB.from('accounts').update({ balance: 0 }).eq('id', accA.id).select();
      expect(upd.data ?? []).toEqual([]);
      const del = await asB.from('transactions').delete().eq('user_id', userA.id).select();
      expect(del.data ?? []).toEqual([]);
      const ins = await asB.from('accounts').insert({ name: 'Intrusa', type: 'CHECKING', balance: 1, user_id: userA.id });
      expect(ins.error?.code).toBe('42501');
      // categoria padrao (is_default) nao pode ser criada por usuario
      const def = await asB.from('categories').insert({ name: 'Falsa padrao', type: 'EXPENSE', is_default: true, user_id: userB.id });
      expect(def.error?.code).toBe('42501');

      // anon (sem token) nao le nada
      const anon = createClient(SB.apiUrl, SB.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      expect((await anon.from('accounts').select('*').eq('id', accA.id)).data ?? []).toEqual([]);

      // os dados de A seguem intactos
      expect(Number((await db.account(userA.id, 'Conta Secreta A'))!.balance)).toBe(9999 - 123.45);
      expect(await db.txs(userA.id)).toHaveLength(1);
    } finally {
      await ctxB.close();
      await deleteUser(userB.id);
    }
  });
});
