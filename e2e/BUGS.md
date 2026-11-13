# Bugs encontrados pela suíte e2e

Medido contra `origin/main` com os PRs #1 a #8 (UI e lógica das fases 2A a 2D). Bugs ainda abertos estão marcados nos specs com `test.fixme(true, 'BUG-NN: ...')`. Os corrigidos viraram testes de regressão ativos.
A coluna **Backlog** cruza com os ids `B#` de `docs/telas/README.md`. "novo" = não estava no backlog.

## Registro original (BUG-03, BUG-25 e BUG-27 já corrigidos no PR #10, ver abaixo)

| Id | Backlog | Tela | Passos | Esperado | Obtido | Arquivo:linha provável | Sev. | Impacto ao usuário |
|---|---|---|---|---|---|---|---|---|
| BUG-03 | novo | qualquer rota inexistente | Abrir `#/rota-que-nao-existe` | Redireciona para a home ou mostra "página não encontrada" | Página totalmente vazia (sem rota catch-all) | `src/app/App.tsx:60-88` (`<Routes>` sem `path="*"`; falta a rota catch-all antes do `</Routes>` na linha 88) | baixa | Link quebrado ou digitado errado deixa o usuário sem saída |
| BUG-25 | novo | todo o modo demo, só no dev server | Criar uma conta, recarregar a página (F5) | A conta continua lá | Estado volta ao inicial: o efeito de persistência grava o estado inicial por cima antes da 2ª leitura do `React.StrictMode`. No build de produção funciona (validado com `E2E_BUILD=1`) | `src/app/providers/AppProvider.tsx:265-271` (efeito de persistência, sem guarda de hidratação; hidratação em `:161`; o listener de autenticação fica em ~`:211`) + `src/main.tsx` | média (só dev) | Em dev os dados do demo somem a cada reload; atrapalha QA e demonstração em `npm run dev`. Em produção não ocorre |
| BUG-27 | novo (a confirmar) | `/` × `/accounts` | Ter uma conta corrente de R$ 1.000 e uma poupança de R$ 500 | Saldo do dashboard e total de contas coerentes, ou rótulo explicando a diferença | `/accounts` mostra "Saldo total em contas R$ 1.500,00"; o dashboard mostra R$ 1.000,00 (poupança fora do saldo) | `src/shared/lib/monthStats.ts:18` (`isLiquidAccount`, só CHECKING e CASH) e `:39` (`currentLiquidBalance`) × `src/pages/settings/ui/AccountsListView.tsx:20` (soma todas as contas) | baixa | Dois totais diferentes sem explicação |

Cobertura que depende de integração externa e continua manual: leitura de PDF por IA (sem chave o app mostra erro claro; o caminho de sucesso não é testado), login real (Supabase, Google, magic link) e envio de lembretes.

## Corrigidos no main (testes de regressão ativos)

| Backlog | O que | Teste |
|---|---|---|
| B1 | `/goals` quebrava sem metas | `goals.spec.ts` estado vazio e criar a primeira meta |
| B2, B3 | Links `/add-card`, `/edit-card/:id`, `/add-account` | `credit-cards.spec.ts` (link do cartão abre a edição, "Novo cartão"), `accounts.spec.ts` |
| B4 | Parcelado e fixo não geravam lançamentos | `transaction-form.spec.ts` "parcelado gera N lançamentos" e "lançamento fixo" |
| B5 | Transferência sem destino | `transaction-form.spec.ts` "transferência debita a origem e credita o destino" |
| B9 | Importação de fatura gravava na conta `'a1'` | `invoice-import.spec.ts` (exige cartão; erro claro sem IA; nenhum lançamento criado) |
| B10 (parte) | Compra no cartão não reduz o saldo da conta | `transaction-form.spec.ts`, `credit-cards.spec.ts` |
| B11 | Logout no demo apagava os dados | `auth.spec.ts` "sair da conta não apaga os dados" |
| B12 | Sem excluir transação / editar não recalcula saldo | `transaction-form.spec.ts` "excluir transação ... recalcula o saldo", "editar ... recalcula" |
| B16 | Ocultar valores não mascarava nada | `dashboard.spec.ts`, `accounts.spec.ts`, `management.spec.ts` |
| B17 | Dois estados de tema | `dashboard.spec.ts`, `management.spec.ts` (Configurações e header concordam) |
| B19 | Anos fixos em Relatórios | `management.spec.ts` "seletor de ano inclui o ano corrente" |
| B20 | Categoria só com nome / sem excluir | `management.spec.ts` (criar receita, excluir, bloqueio com lançamentos), limite de orçamento persiste no estado |
| B21 | Barra fixa do cartão cobria a sidebar | `credit-cards.spec.ts` "barra de ações fixa ... (desktop)" |
| B22 | Convite válido mostrava "Link inválido" | `auth.spec.ts` "convite válido ..." e "token desconhecido" |
| B25 | Datas em UTC (dia errado em UTC-3) | `transaction-form.spec.ts` "data padrão é o dia local" e "dia X no extrato" |
| B26 | `ProtectedRoute` perdia a rota no F5 | `navigation.spec.ts`, `auth.spec.ts` "carga direta mantém a rota" |
| B28 | Aporte em meta não creditava a conta destino | `goals.spec.ts` "aporte em meta debita a origem, credita o destino" |
| B29 | Depositar/Transferir sem ação | `accounts.spec.ts` (abrem o formulário com a conta pré-selecionada) |
| (novo, corrigido) | Rótulos sem associação, botões só com ícone, switches sem nome, Esc no drawer/modal, FAB sem nome, linhas do extrato sem role | `getByLabel`/`getByRole` em todos os specs; `navigation.spec.ts`; `transactions.spec.ts` |
| (novo, corrigido) | Ajuste de saldo dava pontos de gamificação | `accounts.spec.ts` "ajuste de saldo não gera pontos" |
| (novo, corrigido) | Excluir conta com cartão vinculado | `accounts.spec.ts` "excluir conta com cartão vinculado é bloqueado" |

## Corrigidos no PR #10 (histórico mantido nas linhas acima)

- BUG-03: corrigido no PR #10 (rota inexistente mostra "Página não encontrada"). Teste de regressão ativo em `navigation.spec.ts`.
- BUG-25: corrigido no PR #10 (o estado do demo não some mais no F5 em dev). Os testes de persistência rodam também no dev server.
- BUG-27: corrigido no PR #10 só no rótulo: `/accounts` passa a dizer "Patrimônio total em contas" (apoio "Inclui poupança e investimentos"); os valores continuam os mesmos. Os testes aceitam os dois rótulos.

## Limitações

- Itens do backlog sem teste e2e: B6, B7, B8 (modo real, chaves), B13 a B15 (fatura/limite, só unitário), B23, B24, B27, B30 a B36.
- Fonte Material Symbols e demais recursos externos são bloqueados e substituídos por CSS local (testes herméticos e rápidos).
- Carga fria de `/#/login?invite=` não é testável aqui: com `VITE_SKIP_LOGIN=true` o app autentica o usuário demo no reload e sai de `/login`. O convite é coberto sem reload (logout + troca de hash). Cobrir a carga fria exigiria um webServer sem SKIP_LOGIN.
- `E2E_BUILD=1` valida o build de produção (code splitting por rota, sem StrictMode duplo); o teste de falha de chunk roda nos dois modos.
- Alvos de toque < 44px e controles sem nome são **anotados** (`test.info().annotations`, visíveis no relatório HTML), não falham o teste.
