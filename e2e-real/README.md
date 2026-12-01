# E2E em modo real (Supabase local)

Valida as regras de negócio pela tela no modo real: ação → tela → F5 → tela → banco (service role como fonte de verdade).
A suíte demo (`e2e/`, `playwright.config.ts`) continua separada e intacta.

## Subir o ambiente
1. Docker no ar e Supabase CLI instalada.
2. `npm run db:start` (stack `unifinan`, portas 5642x; API `http://127.0.0.1:56421`, Mailpit `http://127.0.0.1:56424`).
   As migrações de `supabase/migrations` são aplicadas na primeira subida; `npm run db:reset` reaplica do zero.
3. `npm run test:e2e:real` (sobe o Vite na porta 5299 com `VITE_IS_DEMO_MODE=false` e as chaves locais).

As chaves vêm de `supabase status -o env` (chaves públicas de demonstração da CLI, só valem localmente). Nada de
`.env.local` nem do projeto remoto é lido: variáveis do processo têm prioridade sobre arquivos `.env` no Vite, e
`e2e-real/env.ts` aborta se a URL não for local.

## Como funciona
- `global-setup.ts`: se as tabelas estiverem sem GRANT (BUG-R2), aplica os grants **só no banco local** via `docker exec`.
- `fixtures.ts`: cada teste cria um usuário único pela Admin API e o apaga no fim (`E2E_KEEP_USERS=1` mantém para depurar).
  A fixture `app` injeta a sessão (`sb-127-auth-token`) e abre o app pronto; `db` consulta o banco; `reload()` espera as
  gravações em voo e dá F5; `clockAt` fixa o relógio do navegador (cartões).
- `auth.spec.ts` faz o login por link mágico de ponta a ponta (Mailpit).
- Bugs conhecidos: `test.fail()` + `// BUG-R<n>`, detalhados em `BUGS.md`.

## Dicas
- `npx playwright test -c playwright.real.config.ts --project=desktop <arquivo>` para rodar um spec.
- `E2E_BUILD=1 npm run test:e2e:real` testa o build de produção.
- Recurso compartilhado: um único stack local; rode uma suíte real por vez.
