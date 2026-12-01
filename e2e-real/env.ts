import { execFileSync } from 'node:child_process';

/**
 * Chaves e URLs do stack Supabase LOCAL (`supabase status -o env`).
 * Nunca le `.env.local` nem aponta para o projeto remoto: se a URL nao for local, aborta.
 * O resultado fica em process.env (E2E_*), herdado pelos workers do Playwright.
 */
export interface LocalSupabaseEnv {
  apiUrl: string;
  anonKey: string;
  serviceRoleKey: string;
  mailpitUrl: string;
}

const parseEnv = (text: string): Record<string, string> =>
  Object.fromEntries(
    text
      .split('\n')
      .map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/))
      .filter((m): m is RegExpMatchArray => !!m)
      .map((m) => [m[1], m[2]]),
  );

export function loadLocalSupabaseEnv(): LocalSupabaseEnv {
  if (!process.env.E2E_SUPABASE_URL) {
    let out = '';
    try {
      out = execFileSync('supabase', ['status', '-o', 'env'], { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    } catch {
      throw new Error('Supabase local fora do ar. Suba com `npm run db:start` (ver e2e-real/README.md).');
    }
    const env = parseEnv(out);
    process.env.E2E_SUPABASE_URL = env.API_URL;
    process.env.E2E_SUPABASE_ANON_KEY = env.ANON_KEY;
    process.env.E2E_SUPABASE_SERVICE_ROLE_KEY = env.SERVICE_ROLE_KEY;
    process.env.E2E_MAILPIT_URL = env.MAILPIT_URL || env.INBUCKET_URL;
  }
  const e: LocalSupabaseEnv = {
    apiUrl: process.env.E2E_SUPABASE_URL || '',
    anonKey: process.env.E2E_SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.E2E_SUPABASE_SERVICE_ROLE_KEY || '',
    mailpitUrl: process.env.E2E_MAILPIT_URL || '',
  };
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(e.apiUrl) || !e.anonKey || !e.serviceRoleKey) {
    throw new Error(`Supabase local invalido (API_URL="${e.apiUrl}"). A suite real so roda contra o stack local.`);
  }
  return e;
}
