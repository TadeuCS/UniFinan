# Telas do UniFinan — índice

Documentação gerada a partir da leitura do código no estado final do `main` (commit `c28c08f`, após os PRs #1 a #10). Descreve **o que o código faz hoje**, não o comportamento desejado. Itens incertos estão marcados como **a confirmar**.

- Roteamento: `src/app/App.tsx` (`HashRouter`, URLs no formato `/#/rota`). Todas as telas são carregadas por `lazyWithRetry` (ver [layout-global.md](layout-global.md)).
- Estado global e regras de negócio: `src/app/providers/AppProvider.tsx` (ações) e `src/shared/lib/finance.ts` (regras puras: saldo, parcelas, faturas, gamificação).
- Totais do mês: `src/shared/lib/monthStats.ts`; estatísticas do dashboard: `src/shared/hooks/useFinancialStats.ts`.
- Persistência: modo demo (`VITE_IS_DEMO_MODE=true`) grava o estado inteiro em `localStorage['finance_app_state_v4']`; no modo real usa Supabase (`src/shared/api/databaseService.ts`) e grava só as `settings` em `localStorage['finance_app_prefs']` (relidas na inicialização).
- Elementos globais (layout, sidebar, header, nav inferior, tema, idioma, ocultar valores, `Modal`, `ErrorBoundary`): ver [layout-global.md](layout-global.md).
- Funcionalidades de ponta a ponta: ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md).
- Testes e2e e como rodar: ver [../README.md](../README.md) e `e2e/BUGS.md`.

## Tabela de rotas

Legenda de status: **ok** = funciona como a UI promete; **parcial** = funciona com lacunas relevantes (descritas na coluna); **quebrado** = a ação principal falha. Nenhuma rota está quebrada no estado atual.

| Rota | Tela | Arquivo | Acesso | Status | Doc |
|---|---|---|---|---|---|
| `/login` | Login / convite | `src/pages/auth/ui/Login.tsx` | Pública (`PublicRoute`: logado vai para `/` ou para a rota de origem) | parcial (modo real sem cobertura e2e; convite só no `localStorage`) | [login.md](login.md) |
| `/` | Dashboard (Início) | `src/pages/dashboard/ui/Dashboard.tsx` | Privada | ok | [dashboard.md](dashboard.md) |
| `/transactions` | Extrato | `src/pages/transactions/ui/TransactionsList.tsx` | Privada | ok | [transactions.md](transactions.md) |
| `/new-transaction` | Nova transação | `src/pages/transactions/ui/TransactionForm.tsx` | Privada; FAB, Quick Actions e botão do header ocultos se `canManageTransactions=false` (rota não bloqueada) | ok (leitura de cupom exige chave OpenRouter) | [new-transaction.md](new-transaction.md) |
| `/edit-transaction/:id` | Editar / excluir transação | `TransactionForm.tsx` | Privada | ok | [new-transaction.md](new-transaction.md) |
| `/import-invoice` | Importar fatura PDF | `src/pages/transactions/ui/InvoiceImport.tsx` | Privada | parcial (exige `VITE_OPENROUTER_API_KEY`; caminho de sucesso sem teste e2e) | [import-invoice.md](import-invoice.md) |
| `/goals` | Metas | `src/pages/goals/ui/Goals.tsx` | Privada; criar, editar e excluir só `role=ADMIN` | ok | [goals.md](goals.md) |
| `/gamification` | Conquistas | `src/pages/gamification/ui/Gamification.tsx` | Privada | ok (recompensa exige chave OpenRouter) | [gamification.md](gamification.md) |
| `/new-account` | Nova conta | `src/pages/accounts/ui/AccountForm.tsx` | Privada | ok | [new-account.md](new-account.md) |
| `/edit-account/:id` | Detalhe, edição e extrato da conta | `AccountForm.tsx` | Privada | ok | [new-account.md](new-account.md) |
| `/new-credit-card` | Novo cartão | `src/pages/credit-cards/ui/CreditCardForm.tsx` | Privada | ok | [new-credit-card.md](new-credit-card.md) |
| `/edit-credit-card/:id` | Detalhe do cartão, fatura e pagamento | `CreditCardForm.tsx` | Privada | ok | [new-credit-card.md](new-credit-card.md) |
| `/notifications` | Notificações | `src/pages/dashboard/ui/NotificationsView.tsx` | Privada | parcial (só dados mock no demo; nada gera notificações) | [notifications.md](notifications.md) |
| `/members` | Membros | `src/pages/settings/ui/MembersView.tsx` | Privada; ações só `role=ADMIN` | parcial (sem persistência no modo real) | [members.md](members.md) |
| `/accounts` | Contas | `src/pages/settings/ui/AccountsListView.tsx` | Privada | ok | [accounts.md](accounts.md) |
| `/cards` | Cartões de crédito | `src/pages/settings/ui/CardsListView.tsx` | Privada | ok | [cards.md](cards.md) |
| `/categories` | Categorias | `src/pages/settings/ui/CategoriesView.tsx` | Privada | ok | [categories.md](categories.md) |
| `/budgets` | Orçamentos | `src/pages/settings/ui/BudgetsView.tsx` | Privada | ok | [budgets.md](budgets.md) |
| `/reports` | Relatórios | `src/pages/settings/ui/ReportsView.tsx` | Privada; `canViewReports` **não** é verificado | ok | [reports.md](reports.md) |
| `/settings` | Configurações | `src/pages/settings/ui/SettingsView.tsx` | Privada | parcial (lembretes só salvam preferências) | [settings.md](settings.md) |
| `*` | Página não encontrada | `src/pages/not-found/ui/NotFound.tsx` | Dentro do layout privado (exige login) | ok | [not-found.md](not-found.md) |

`src/pages/settings/ui/ManagementViews.tsx` é só um barrel que reexporta as 7 telas de gestão (`MembersView`, `AccountsListView`, `CardsListView`, `CategoriesView`, `BudgetsView`, `ReportsView`, `SettingsView`); `App.tsx` importa cada uma por `lazyWithRetry`.

As antigas rotas inexistentes `/add-account`, `/add-card` e `/edit-card/:id` não são mais linkadas; qualquer URL desconhecida cai na rota `*` ("Página não encontrada").

**Proteção de rota:** `ProtectedRoute` espera `isAuthLoading` (mostra um spinner `role="status"`) e, sem usuário, redireciona para `/login` guardando a origem em `location.state.from`; `PublicRoute` devolve o usuário logado para essa origem (ou `/`). O deep link e o F5 em rota interna são preservados (`src/app/App.tsx:27-45`).

## Mapa de navegação

```
/login ──(login ok)──> / (ou a rota de origem)

Nav inferior (mobile, só em / /transactions /goals /gamification):
  Início(/)  Extrato(/transactions)  [+ "Nova transação"](/new-transaction)  Metas(/goals)  Conquistas(/gamification)

Sidebar (desktop fixa; mobile = drawer aberto pelo avatar do header, role="dialog"):
  Principal:  Início(/)  Extrato(/transactions)  Notificações(/notifications, com contador)
  Gerenciar:  Contas(/accounts)  Cartões(/cards)  Categorias(/categories)  Membros(/members)
  Análise:    Orçamentos(/budgets)  Metas(/goals)  Relatórios(/reports)  Conquistas(/gamification)
  Sistema:    Importar fatura(/import-invoice)  Configurações(/settings)
  Rodapé:     Convidar amigos (share)  ·  Sair da conta (com confirmação)
  Topo:       cartão "Nível N · X pontos" -> /gamification

Header (só nas 4 rotas-aba): avatar/menu (mobile) | título da aba (desktop) | olho (ocultar valores) | sino -> /notifications | ThemeToggle | "Nova transação" (desktop)
```

| Destino | Como se chega |
|---|---|
| `/` | Nav inferior "Início"; sidebar "Início"; após salvar transação; voltar de `/notifications` |
| `/transactions` | Nav inferior "Extrato"; sidebar "Extrato"; após importar fatura; "Ir para o extrato" quando a transação editada não existe |
| `/new-transaction` | FAB "Nova transação" (mobile); botão "Nova transação" do header (desktop); Quick Actions do dashboard: "Despesa" (`?type=EXPENSE`), "Receita" (`?type=INCOME`), "Escanear" (`?scan=true`); botões "Depositar" (`?type=INCOME&accountId=`) e "Transferir" (`?type=TRANSFER&accountId=`) do detalhe da conta; estados vazios do extrato e do cartão |
| `/edit-transaction/:id` | Clique numa linha de `/transactions` |
| `/import-invoice` | Quick Action "Fatura"; sidebar "Importar fatura"; botão de upload em `/cards`; Configurações > Integrações > "Importar Fatura PDF" |
| `/goals` | Nav inferior "Metas"; sidebar "Metas" |
| `/gamification` | Nav inferior "Conquistas"; sidebar "Conquistas"; cartão de nível da sidebar; widget "Nível e conquistas" do dashboard |
| `/new-account` | "Nova conta" em `/accounts`; "Adicionar conta" do widget Contas vazio; "Criar conta" do formulário de transação sem contas |
| `/edit-account/:id` | Item do widget Contas do dashboard; item de `/accounts` |
| `/new-credit-card` | "+ Novo cartão" e "Adicionar cartão" do widget Cartões; "Novo cartão" e "Cadastrar primeiro cartão" em `/cards`; "Cadastrar cartão" em `/import-invoice` |
| `/edit-credit-card/:id` | Cartão do widget Cartões (`aria-label` "Editar cartão X"); item de `/cards` |
| `/notifications` | Sino do header; item da sidebar |
| `/members` `/categories` `/reports` `/settings` | Somente pela sidebar/drawer |
| `/accounts` | Sidebar; "Ver todas" do widget Contas |
| `/cards` | Sidebar; voltar/salvar do formulário de cartão |
| `/budgets` | Sidebar; "Definir" / "Ajustar" do widget Orçamentos |

Observação: as telas de gestão, formulários e `/notifications` não têm header global nem nav inferior; cada uma traz seu botão "Voltar" (`PageHeader` ou `IconButton`). Em desktop a sidebar fixa está sempre visível.

## Glossário

| Conceito | Definição no código |
|---|---|
| **Conta** (`Account`) | Carteira de saldo: `CHECKING` (corrente), `SAVINGS` (poupança), `INVESTMENT` (investimento), `CASH` (dinheiro). O `balance` é alterado só por lançamentos `COMPLETED` (`balanceEffects`, `finance.ts`). Só `CHECKING` e `CASH` são contas **líquidas** (`isLiquidAccount`, `monthStats.ts`). |
| **Cartão** (`CreditCard`) | Tem `limit`, `closingDay`, `dueDay`, `color` (gradiente) e `linkedAccountId` (conta que paga a fatura; o formulário só lista corrente e poupança). `currentInvoice` agora é **derivado** (fatura aberta) no provider. |
| **Fatura aberta** | Soma das compras do cartão no ciclo atual, com limite superior de data (`openInvoiceAmount`, `getCardStats`). |
| **Fatura fechada** | Lançamento memo `EXPENSE`/`PENDING` com `categoryId 'bill'` e `invoiceCardId`, descrição "Fatura <cartão>", gerado automaticamente no vencimento quando o ciclo fecha (`computeInvoiceBills`). **Não mexe no saldo e não entra em receita/despesa.** |
| **Pagamento de fatura** | Lançamento `EXPENSE`/`COMPLETED` com `categoryId 'pay'`, `invoiceCardId` e `settledBills` (log do que baixou). Baixa só faturas do mesmo cartão, da mais antiga para a mais nova; pagamento parcial reduz o valor da fatura e a mantém `PENDING`. Excluir o pagamento (ou voltá-lo a "pendente") **estorna**: reabre as faturas baixadas. |
| **Compra no cartão** | Transação com `creditCardId`: sempre `COMPLETED`, **nunca altera saldo**; o dinheiro sai no pagamento da fatura. Conta como despesa no dia da compra. |
| **Transação** (`Transaction`) | `type`: `EXPENSE`, `INCOME`, `TRANSFER`. `status`: `COMPLETED` ("Conciliado") ou `PENDING` ("Pendente"/"Agendado"). `TRANSFER` tem `toAccountId`: debita a origem e credita o destino. |
| **Série** | Parcelado (`INSTALLMENT`, valor informado = **total**, 2 a 60 parcelas, "X (i/N)") ou fixo (`RECURRING`, mesmo valor; horizonte de 30 dias, 26 semanas, 12 meses ou 3 anos). Todas as ocorrências compartilham `parentTransactionId`; só a 1ª nasce efetivada, as seguintes `PENDING`. |
| **Previsto × Realizado** | Botão do saldo do dashboard (`showProvisioned`): "Previsto" inclui lançamentos pendentes até o fim do mês; "Realizado" só os efetivados. |
| **Orçamento** | Não é entidade: é o `budgetLimit` de uma `Category` de despesa. Gasto do mês por categoria comparado ao limite (`useFinancialStats.budgetsData`). |
| **Meta** (`Goal`) | `targetAmount`, `currentAmount`, `monthlyContribution`, `deadline`, `icon`. O `currentAmount` só muda por aporte. Aporte cria `TRANSFER` (`categoryId 'inv'`, com `goalId`) da conta de origem para a de destino. |
| **Ajuste de saldo** | Lançamento `categoryId 'adj'` criado ao editar o saldo de uma conta (diferença). Ver decisões abaixo. |
| **Gamificação** | `totalPoints` (+10 por operação de lançamento, exceto ajuste de saldo), `level` (1000 pontos por nível), `currentStreak` (dias seguidos com lançamento) e conquistas são **derivados** dos dados (`deriveGamification`); o header, a sidebar, o dashboard e `/gamification` leem o mesmo nível. Conquistas: "Primeiro Passo" (há despesa), "Economista Jr" (economiza 10% da renda do mês), "Mestre do Orçamento" (sequência de 30 dias). |
| **Membros e permissões** | `User.role`: `ADMIN` ou `MEMBER`; `permissions`: `canManageTransactions` (esconde FAB, Quick Actions e botão do header) e `canViewReports` (não verificado em lugar nenhum). `status: PENDING` com `inviteToken` (expira em 5 min) e `accessCode` de 6 dígitos. Membros só existem no estado local. Não há UI para editar permissões. |
| **Modo demo** | `VITE_IS_DEMO_MODE=true`: tudo em `localStorage`; estado inicial `INITIAL_STATE` com `MOCK_USER`, 1 conta "Carteira" (dinheiro, R$ 0), 3 notificações mock e o parceiro "Sam". `VITE_SKIP_LOGIN=true` força `MOCK_USER` logado a cada carga. |

### Decisões registradas

- **Ajuste de saldo (`categoryId 'adj'`)**: corrige o saldo e **conta no fluxo do mês** (receita/despesa do dashboard, relatórios e extrato, via `countsAsFlow`, só em contas líquidas), mas **não dá pontos** (`addTransaction` passa 0 pontos) e **não entra** em sequência, conquistas nem "Economia" de Conquistas (`isAdjustment` é excluído de `currentStreak`, `deriveGamification` e do cálculo de economia). Teste: `accounts.spec.ts` "ajuste de saldo (editar) nao gera pontos de gamificacao".
- **Dois totais de patrimônio**: "**Patrimônio total em contas**" (`/accounts`) soma **todas** as contas (inclui poupança e investimentos; cartões não entram). "**Disponível hoje**" (card de saldo do dashboard, só em "Previsto" e no mês corrente) soma só as contas **líquidas** (corrente e dinheiro; hint "Não inclui poupança nem investimentos"). Os valores diferem de propósito (corrigido no PR #10 apenas no rótulo, ex. BUG-27).
- **Fatura e pagamento são memo/liquidação**: não entram em receita/despesa, gráfico nem orçamento (`isInvoiceSettlement`); a despesa aparece na compra. Transferência nunca é despesa.
- **Tema**: fonte única `settings.theme` (`light` | `dark` | `system`; padrão `light`); `ThemeToggle` alterna claro/escuro e grava explicitamente.

## Riscos e pendências

| # | Risco / pendência | Detalhe | Ação sugerida |
|---|---|---|---|
| R1 | **`VITE_OPENROUTER_API_KEY` exposta no bundle** | Todo `VITE_*` é embutido no JavaScript do navegador. `aiService.ts` usa a chave (OpenRouter, token de desenvolvimento no `.env.example`, a ser revogado e rotacionado antes do deploy) direto no cliente (scan de cupom, importação de fatura PDF, recompensa de gamificação). Risco: uso da cota por terceiros. Sem a chave, as três funções mostram erro claro e não quebram. | Mover as chamadas ao LLM para um proxy/Edge Function e remover a variável do cliente. Até lá, usar chave restrita por domínio e cota. |
| R2 | **Migração SQL do Supabase pendente (NÃO aplicada)** | As colunas `transactions.to_account_id`, `transactions.parent_transaction_id`, `transactions.invoice_card_id` e `transactions.settled_bills` não são gravadas (`databaseService.createTransaction/updateTransaction`). No modo real, ao recarregar: transferência perde o destino, séries perdem o agrupamento (excluir "toda a série" deixa de funcionar), faturas/pagamentos perdem o vínculo com o cartão (o cartão da fatura é inferido pela descrição exata "Fatura <nome>") e pagamentos perdem o log para estorno. Detalhe em `docs/ui-standardization/CONTRATO-2L.md` §7. | Requer OK explícito do usuário para aplicar a migração e incluir as colunas nos inserts. |
| R3 | **Modo real: convites só no `localStorage`** | `familyMembers` no modo real é só `[usuário]`; membros, convites, notificações e dados de gamificação não existem no Supabase. Um convite só é válido no navegador do administrador. | Criar tabelas/Edge Function de convite antes de oferecer o recurso no modo real. |
| R4 | **Sem exclusão de cartão** | Não há `deleteCreditCard` no provider nem botão na UI; só criar e editar. | Implementar (definir o destino das compras e faturas do cartão). |
| R5 | **`lazyWithRetry` pode entrar em loop de reload** | A guarda contra loop usa `sessionStorage['chunk_reload_once']`. Se `sessionStorage` lançar exceção (leitura devolve `false`, gravação é engolida) **e** o chunk falhar sempre, a página recarrega indefinidamente. Arquivo: `src/app/lazyWithRetry.ts`. | Usar fallback persistente ou não recarregar quando a flag não pôde ser gravada. |
| R6 | Backlog 2A (baixo) | `useDialog`: Shift+Tab escapa do dialog quando o foco está no próprio container (`active === container`); `IconSelect` (componente sem uso hoje) tem `aria-label` em inglês (nome do ícone); o foco inicial do dialog (1º focável) pode sobrescrever o `autoFocus` de campos em modais de formulário (a confirmar em execução); `DateNavigator` usa `setMonth` e pula o mês quando a data é dia 29 a 31 (`src/shared/ui/DateNavigator.tsx:21`). | Corrigir em PR de a11y. |
| R7 | Backlog 2B (baixo) | Importação de fatura: "Já lançado" compara a descrição exata (parcela do PDF "LOJA 01/03" × app "LOJA (1/3)" duplica); sem categoria de despesa, todos os itens ficam inválidos; arquivo e cartão não são travados durante a leitura; mensagem vazia do extrato com período De/Até ainda diz "Navegue pelos meses". Detalhes em [import-invoice.md](import-invoice.md) e [transactions.md](transactions.md). | — |
| R8 | Backlog 2D (baixo) | Categorias `is_default` vindas do banco mostram o botão excluir (o banco recusa e a UI mostra mensagem de erro); `deleteError` persiste ao trocar de aba em `/categories`; modal "Organizar dashboard" de Configurações só reordena (mostrar/ocultar só em Início) e nomeia o gráfico com `t('sidebar.extract')` ("Extrato Completo"). | — |
| R9 | Backlog 2L (baixo, latente) | Pagamentos antigos sem `settledBills` não reabrem faturas; editar o valor de um pagamento já `COMPLETED` não rebaixa/reabre faturas (`updateTransaction` só trata a troca de status). | — |
| R10 | Permissões | `canViewReports` nunca é verificado; `canManageTransactions` só esconde os atalhos (a rota `/new-transaction` continua acessível); sem UI para editar permissões. | Definir regra de produto. |
| R11 | Backlog e2e (baixo) | Cabeçalho de `e2e/BUGS.md` desatualizado ("PRs #1 a #8"); 1ª execução do demo (`INITIAL_STATE`) sem cobertura; regex aceita o rótulo antigo "Saldo total em contas"; `management.spec.ts:156` usa `new Date()` do Node (fuso); sem workflow de CI rodando `test:e2e:build`. | — |
| R12 | Erros do modo real só vão ao `console` | `databaseService` registra falhas com `console.error` e o estado local segue como se tivesse gravado (exceto `deleteCategory`, que reverte). | A confirmar o impacto com RLS real. |
| R13 | Cobertura de i18n baixa | Só `SettingsView` e o título/filtros do extrato usam `t()`; o resto está em português fixo. A moeda é sempre BRL; o `Intl` usa o idioma escolhido em `useMoney`, mas datas e vários textos seguem `pt-BR`. | — |

## Backlog de bugs

IDs estáveis (`B1`…`B36`) do relatório original. Status reflete `c28c08f` (main). "Teste e2e" cita o spec de regressão em `e2e/`; "sem e2e" = só verificação manual/unitária. Itens **novos** abaixo da tabela.

| ID | Sev. | Tela | Descrição original | Status | Teste e2e |
|---|---|---|---|---|---|
| B1 | alta | `/goals` | `EmptyState` sem import; tela quebrava sem metas | corrigido no PR #1 | `goals.spec.ts` (estado vazio; criar a primeira meta) |
| B2 | alta | `/`, `/cards` | Links para `/add-card` e `/edit-card/:id` (rotas inexistentes) | corrigido nos PRs #5 (widget) e #6 (`/cards`) | `credit-cards.spec.ts` |
| B3 | alta | `/accounts` | "+ Nova Conta" apontava para `/add-account` | corrigido no PR #6 | `accounts.spec.ts` |
| B4 | alta | `/new-transaction` | Parcelado e fixo não geravam lançamentos | corrigido nos PRs #3 (lógica) e #7 (UI) | `transaction-form.spec.ts` (parcelado, fixo) |
| B5 | alta | `/new-transaction` | Transferência sem destino | corrigido nos PRs #3 e #7 | `transaction-form.spec.ts` (transferência) |
| B6 | alta | global (modo real) | Criações com `user_id='u1'` | corrigido no PR #3 | sem e2e (modo real) |
| B7 | alta | Gemini | Lia `VITE_API_KEY`; o `.env.example` define `VITE_OPENROUTER_API_KEY` | corrigido no PR #3 (lê `VITE_OPENROUTER_API_KEY`) | sem e2e (sem chave: erro claro em `invoice-import.spec.ts`, `gamification.spec.ts`) |
| B8 | alta | global (segurança) | Segredos `VITE_*` no bundle | **aberto (parcial)**: Belvo, Stripe, Upstash, OneSignal e OpenAI removidos do cliente no PR #3; `VITE_OPENROUTER_API_KEY` continua exposta (R1) | sem e2e |
| B9 | alta | `/import-invoice` | PDF ignorado, conta `'a1'` fixa, sem cartão | corrigido no PR #7 (lê o PDF por IA, exige cartão, revisão antes de gravar) | `invoice-import.spec.ts` (sem chave); caminho de sucesso só manual |
| B10 | alta | `/`, `/reports` | Cartão contado 2 a 3 vezes; `TRANSFER` virava despesa | corrigido no PR #3 | `transaction-form.spec.ts`, `credit-cards.spec.ts` |
| B11 | alta | global (demo) | Logout no demo apagava os dados | corrigido no PR #3 | `auth.spec.ts` "sair da conta nao apaga os dados" |
| B12 | média | `/edit-transaction/:id` | Editar não recalculava saldo; sem excluir transação | corrigido nos PRs #3 e #7 | `transaction-form.spec.ts` (editar, excluir) |
| B13 | média | `/edit-credit-card/:id` | Pagamento baixava fatura de outro cartão; parcial não baixava | corrigido no PR #3 (`settleInvoices` por cartão, parcial reduz) | sem e2e (unitário) |
| B14 | média | `/`, cartão | Fatura aberta sem limite superior de data | corrigido no PR #3 (`openInvoiceAmount`) | sem e2e (unitário) |
| B15 | média | `/cards` | "Fatura Atual" usava `currentInvoice` (sempre 0) | corrigido nos PRs #3 (derivado) e #6 | `credit-cards.spec.ts` "compra no cartao entra na fatura atual" |
| B16 | média | header, `/settings` | `isBalanceHidden` não mascarava valores | corrigido nos PRs #3 (`useMoney`) e #5 a #8 (uso nas telas) | `dashboard.spec.ts`, `accounts.spec.ts`, `management.spec.ts` |
| B17 | média | header, `/settings` | (a) `dark:` seguia o SO; (b) dois estados de tema | corrigido: (a) no PR #1, (b) no PR #3 (`settings.theme`) | `dashboard.spec.ts`, `management.spec.ts` |
| B18 | média | global | Tokens `primary-*`/`danger-*` sem CSS | corrigido no PR #1 | sem e2e |
| B19 | média | `/reports` | Anos fixos 2023–2025 | corrigido no PR #6 (anos dos lançamentos + atual + anterior) | `management.spec.ts` "seletor de ano" |
| B20 | média | `/categories`, `/budgets` | Modal só com nome; edição não persistia | corrigido nos PRs #3 (persiste) e #6 (modal com tipo, ícone, cor; excluir) | `management.spec.ts` |
| B21 | média | `/edit-credit-card/:id` | Barra fixa cobria a sidebar desktop | corrigido no PR #8 | `credit-cards.spec.ts` (desktop) |
| B22 | média | `/login`, `/members` | Convite só no `localStorage`; "Link inválido" inalcançável | **parcial**: "Link inválido" corrigido no PR #6 (`auth.spec.ts`); convite continua só no `localStorage` do navegador do admin (R3) | `auth.spec.ts` |
| B23 | média | `/login` | UI imitava a página de login do Google | corrigido no PR #6 (sem imitação; "Continuar com Google" desabilitado no demo) | sem e2e |
| B24 | média | `/edit-transaction/:id` | Formulário resetado ao mudar `transactions`; clique de arquivo sem gesto | corrigido no PR #7 (preenche uma vez por id; leitura de cupom só por gesto) | `transaction-form.spec.ts` (editar) |
| B25 | média | formulários com data | `new Date('AAAA-MM-DD')` = meia-noite UTC; dia anterior em UTC-3 | corrigido no PR #3 (`@shared/lib/date`) | `transaction-form.spec.ts` (data padrão e dia X); fuso fixo `America/Sao_Paulo` |
| B26 | média | rotas privadas | `ProtectedRoute` ignorava `isAuthLoading` | corrigido no PR #3 | `navigation.spec.ts`, `auth.spec.ts` |
| B27 | média | `/goals` | "Dica da IA" era texto fixo e falso | corrigido no PR #8 (removida) | sem e2e |
| B28 | média | `/goals` | Aporte não creditava a conta destino | corrigido nos PRs #3 e #8 | `goals.spec.ts` (aporte) |
| B29 | baixa | `/edit-account/:id` | Depositar/Transferir sem ação | corrigido no PR #8 | `accounts.spec.ts` |
| B30 | baixa | `/settings` | Open Finance "Adicionar" sem `onClick`; serviços não usados | corrigido: serviços removidos (PR #3); item vira selo "Em breve" (PR #6) | sem e2e |
| B31 | baixa | `/` | Layout padrão sem `GAMIFICATION` e sem como adicioná-lo | corrigido nos PRs #3 (padrão) e #5 (mostrar/ocultar em Início) | `dashboard.spec.ts` ("Organizar inicio") |
| B32 | baixa | `/gamification`, header | Nível, sequência e conquistas nunca atualizavam | corrigido nos PRs #3 e #8 (derivados) | `gamification.spec.ts` |
| B33 | baixa | `/` | Typo `totArthurpense` | corrigido no PR #1 | sem e2e |
| B34 | baixa | várias | ~23× `dark:text-slate-800` | corrigido no PR #1 | sem e2e |
| B35 | baixa | `/settings` | Dias da semana ambíguos; versão divergente | corrigido no PR #6 (abreviações com `aria-label`; versão lida de `package.json`) | sem e2e |
| B36 | baixa | global | Cópia morta do i18n; "Financial Bonding" sem tradução | corrigido (cópia morta removida no PR #3; a chave `gamification` está traduzida) | sem e2e |

Itens **novos** (não estavam no backlog original):

| ID | Sev. | Tela | Descrição | Status |
|---|---|---|---|---|
| BUG-03 | baixa | qualquer rota inexistente | Página totalmente em branco (sem rota `*`) | corrigido no PR #10 (`NotFound`); `navigation.spec.ts` |
| BUG-25 | média (só dev) | demo, dev server | Estado voltava ao inicial no F5 (StrictMode) | corrigido no PR #10 (`hydratedRef` na persistência); testes de persistência rodam no dev server |
| BUG-27 | baixa | `/` × `/accounts` | Dois totais diferentes sem explicação | corrigido no PR #10 só no rótulo ("Patrimônio total em contas" × "Disponível hoje"); ver Decisões |
| N1 | baixa | global | Ajuste de saldo dava pontos de gamificação | corrigido (0 pontos, fora de sequência e conquistas); `accounts.spec.ts` |
| N2 | baixa | `/edit-account/:id` | Excluir conta com cartão vinculado | corrigido (bloqueado com mensagem); `accounts.spec.ts` |
| N3 | média | `lazyWithRetry` | Possível loop de reload se `sessionStorage` lançar exceção e o chunk falhar sempre | **aberto** (R5) |
| N4 | baixa | `Modal`/`Sidebar` (`useDialog`) | Shift+Tab escapa do dialog com foco no container | **aberto** (R6) |
| N5 | baixa | `DateNavigator` | `setMonth` pula mês em dias 29 a 31 | **aberto** (R6) |
| N6 | baixa | `/import-invoice` | Detecção "Já lançado" por descrição exata; sem categoria de despesa tudo fica inválido; arquivo e cartão destravados durante a leitura | **aberto** (R7) |
| N7 | baixa | `/transactions` | Mensagem vazia com período De/Até ainda diz "Navegue pelos meses" | **aberto** (R7) |
| N8 | baixa | `/categories` | Categorias `is_default` do banco mostram excluir (banco recusa); `deleteError` persiste ao trocar de aba | **aberto** (R8) |
| N9 | baixa | `/settings` | Modal "Organizar dashboard" só reordena; nomeia o gráfico como "Extrato Completo" | **aberto** (R8) |
| N10 | baixa | `/edit-transaction/:id` | Editar valor de pagamento de fatura já efetivado não rebaixa; pagamentos antigos sem `settledBills` não reabrem | **aberto** (R9) |
| N11 | média | global | Sem exclusão de cartão | **aberto** (R4) |

### B# ainda abertos (resumo)

B8 (parcial: chave OpenRouter no bundle) e B22 (parcial: convite só local). Novos abertos: N3 a N11. Itens do backlog original sem teste e2e de regressão: B6, B7, B8, B13, B14, B18, B23, B27, B30, B33 a B36.
