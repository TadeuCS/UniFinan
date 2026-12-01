import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createUser, deleteUser, SB } from './fixtures';
import { createClient } from '@supabase/supabase-js';

/**
 * Pre-condicao do ambiente LOCAL.
 * BUG-R2: as migracoes criam as tabelas sem GRANT para `authenticated`/`service_role`. Em um banco novo
 * (CLI recente: tabelas de `public` nao ficam expostas por padrao) toda leitura/gravacao do app falha com
 * 42501 "permission denied" - e o app engole o erro. Para conseguir testar as regras de negocio, aplicamos
 * os GRANTs SO no banco local de teste (docker do stack `supabase_db_<project_id>`). O teste
 * `infra.spec.ts` continua acusando o bug nas migracoes ate o fix entrar.
 */
const TABLES = ['accounts', 'credit_cards', 'categories', 'goals', 'transactions'];

async function hasGrants(): Promise<boolean> {
  const u = await createUser('setup');
  try {
    const client = createClient(SB.apiUrl, SB.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    await client.auth.setSession({ access_token: u.session.access_token, refresh_token: u.session.refresh_token });
    const { error } = await client.from('accounts').select('id').limit(1);
    if (error && error.code !== '42501') throw new Error(`global-setup: ${error.message}`);
    return !error;
  } finally {
    await deleteUser(u.id);
  }
}

export default async function globalSetup() {
  if (await hasGrants()) return;
  const projectId = readFileSync('supabase/config.toml', 'utf8').match(/^project_id\s*=\s*"([^"]+)"/m)?.[1];
  if (!projectId) throw new Error('global-setup: project_id nao encontrado em supabase/config.toml');
  const sql =
    `grant select, insert, update, delete on ${TABLES.map((t) => `public.${t}`).join(', ')} to authenticated, service_role;`;
  execFileSync('docker', ['exec', `supabase_db_${projectId}`, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  console.warn(`[e2e-real] BUG-R2: GRANTs ausentes nas migracoes; aplicados so no banco local (${projectId}).`);
  if (!(await hasGrants())) throw new Error('global-setup: GRANTs aplicados mas o acesso continua negado');
}
