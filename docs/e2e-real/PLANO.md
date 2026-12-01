# E2E em modo real (Supabase local) — Spec e plano

Atualizado: 2026-12-01. Branch `test/e2e-real-supabase`, worktree `.claude/worktrees/e2e-real`.

## Objetivo
Validar pela tela as regras de negócio do UniFinan no **modo real** (Supabase), sem depender de ambiente remoto,
e registrar cada bug encontrado como issue no GitHub, pronta para virar branch de hotfix.

A suíte atual (`e2e/*.spec.ts`, `playwright.config.ts`) roda só em modo demo (localStorage) e continua intacta.
A persistência real (funcionalidade 45 em `docs/telas/FUNCIONALIDADES.md`) não tem nenhum e2e.

## Ambiente local (já no ar)
- `supabase/config.toml`: `project_id = "unifinan"`, portas 5642x (não colidem com os stacks `rumo` 553xx e `locatto` 543xx).
- Subir: `supabase start -x edge-runtime,logflare,vector,imgproxy` (no worktree). Migrações de `supabase/migrations` aplicadas.
- API `http://127.0.0.1:56421`, DB `postgresql://postgres:postgres@127.0.0.1:56422/postgres`, Mailpit `http://127.0.0.1:56424`, Studio `http://127.0.0.1:56423`.
- Chaves: obter com `supabase status -o env` (ANON_KEY, SERVICE_ROLE_KEY). São as chaves públicas de demonstração da CLI, só valem localmente. Nunca usar o projeto remoto nem o `.env.local`.
- Auth: magic link chega no Mailpit; `site_url = http://localhost:5199`.

## Escopo
1. `playwright.real.config.ts` separado (porta 5299, `VITE_IS_DEMO_MODE=false`, `VITE_SKIP_LOGIN=false`, `VITE_SUPABASE_URL`/`ANON_KEY` locais lidos de `supabase status -o env` no globalSetup ou em script). Projetos mobile e desktop como na config demo.
2. Fixture `e2e-real/fixtures.ts`: cada teste cria um **usuário único** via Admin API (service role, só no runner Node) e entra pela tela:
   - 1 teste cobre o **login por link mágico de ponta a ponta** (digita e-mail em `/login`, busca o link no Mailpit via API, abre o link, chega ao dashboard).
   - Os demais podem injetar a sessão (signInWithPassword no Node + gravar no localStorage a chave `sb-127-auth-token` antes do load) para ficar rápidos.
   - Isolamento: usuários distintos → testes paralelos sem reset de banco.
3. Helper de verificação no banco (service role, Node) para conferir o que foi gravado (fonte de verdade), além do que a tela mostra **após reload** (F5 é o teste-chave da persistência real).
4. Specs em `e2e-real/` cobrindo regras de negócio (cada uma: ação na tela → assert na tela → reload → assert na tela → assert no banco quando útil):
   - Auth: magic link, logout, rota protegida, sessão mantém a rota no F5.
   - Contas: criar com saldo inicial, editar, ajuste de saldo (lançamento `adj`), excluir (apaga lançamentos), totais de `/accounts` × dashboard.
   - Transações: despesa/receita efetivada altera saldo e persiste; pendente não altera; efetivar pendente; editar recalcula; excluir reverte; parcelado (N lançamentos, centavos exatos, série) e exclusão "Toda a série" após reload; fixo; transferência (origem/destino persistem, não é despesa).
   - Cartões: criar, compra no cartão não altera saldo, fatura aberta, fechamento gera "Fatura", pagamento parcial/total e estorno (reabre após reload, `settled_bills`).
   - Metas: criar, editar, excluir, aporte (débito/crédito e soma na meta, persistem).
   - Categorias e orçamentos: criar/editar/excluir categoria própria; limite de orçamento persiste; categoria padrão não excluível.
   - Segurança (RLS): usuário B não vê dados do A (tela e API com anon key + token do B).
   - Robustez: falha de gravação no banco (ex.: interceptar `/rest/v1/*` com 500) — o usuário deve ser avisado e o estado não pode mentir após reload. Registrar o comportamento real.
   - Performance: tempo até o dashboard pronto após login e após reload (anotar; falhar só se > 3 s local).
5. Scripts no `package.json`: `db:start`, `db:stop`, `db:reset`, `test:e2e:real`.
6. `e2e-real/README.md` curto: como subir o ambiente e rodar.
7. `e2e-real/BUGS.md`: um bloco por bug (formato de issue abaixo). Teste que expõe bug: `test.fail()` com comentário `// BUG-R<n>: <título>` (a suíte fica verde e o teste vira regressão quando o fix entrar).

## Fora de escopo
- Corrigir bugs de produto (vão para issues/hotfix). Exceção: ajuste mínimo de testabilidade sem mudar comportamento (ex.: `aria-label`), declarado no PR.
- IA (OpenRouter) real, Google OAuth real, push/lembretes.
- Mudar a suíte demo existente.

## Formato de bug (vira issue)
```
### BUG-R<n>: <título curto, imperativo do problema>
- Severidade: crítica | alta | média | baixa
- Tela/rota:
- Passos:
- Esperado:
- Obtido:
- Evidência: teste `e2e-real/<arquivo>:<linha>`, query no banco, screenshot
- Causa provável: `src/...:linha`
- Branch sugerida: `hotfix/<slug>`
```

## Critérios de aceite
- `npm run test:e2e:real` verde nos 2 projetos (bugs conhecidos como `test.fail()`), rodado 2x seguidas sem flakiness.
- `npx tsc --noEmit` e `npm run lint` sem novos erros; suíte demo continua verde.
- Nada do `.env.local` nem do projeto remoto é lido ou alterado.
- Cada bug reproduzido de forma determinística e documentado em `e2e-real/BUGS.md`.

## Riscos e decisões
- Recurso compartilhado: um único stack Supabase local → um agente por vez rodando a suíte real.
- Decisão: usuários por teste em vez de `db reset` (paralelo e rápido).
- Decisão: login por link mágico real em 1 teste; sessão injetada nos demais.
- `onAuthStateChange` + `getSession` podem carregar dados 2x: medir e registrar se causar efeito visível.
