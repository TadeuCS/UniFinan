import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from './fixtures';

test.describe('Infra: migracoes', () => {
  // So um projeto: e uma verificacao estatica dos arquivos de migracao.
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'verificacao estatica, roda 1x'));

  // BUG-R2: sem GRANT, um banco novo (supabase start/db reset, projeto novo) nega tudo ao app com 42501
  test('migracoes concedem acesso as tabelas do app ao papel authenticated', () => {
    test.fail(true, 'BUG-R2: migracoes sem GRANT para authenticated (o global-setup aplica so no banco local de teste)');
    const sql = readdirSync('supabase/migrations')
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8'))
      .join('\n')
      .toLowerCase();
    const tables = [...sql.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThan(0);
    // grant em massa no schema (padrao do Supabase) cobre todas as tabelas
    if (/grant[^;]*\b(select|all)\b[^;]*on all tables in schema public[^;]*to[^;]*\bauthenticated\b/.test(sql)) return;
    const missing = tables.filter(
      (t) => !new RegExp(`grant[^;]*\\b(select|all)\\b[^;]*on[^;]*(?:public\\.)?${t}\\b[^;]*to[^;]*\\bauthenticated\\b`).test(sql),
    );
    expect(missing, 'tabelas sem GRANT para authenticated').toEqual([]);
  });
});
