# Telas do UniFinan — índice

Documentação gerada a partir da leitura do código (commit base `606af42`). Descreve **o que o código faz hoje**, não o comportamento desejado. Itens incertos estão marcados como **a confirmar**.

- Roteamento: `src/app/App.tsx` (`HashRouter`, URLs no formato `/#/rota`).
- Estado global e regras de negócio: `src/app/providers/AppProvider.tsx`.
- Cálculos do dashboard: `src/shared/hooks/useFinancialStats.ts`.
- Persistência: modo demo (`VITE_IS_DEMO_MODE=true`) grava o estado inteiro em `localStorage['finance_app_state_v4']`; no modo real usa Supabase (`src/shared/api/databaseService.ts`) e grava só as `settings` em `localStorage['finance_app_prefs']`.
- Elementos globais (layout, sidebar, header, nav inferior, tema, idioma, ocultar saldo): ver [layout-global.md](layout-global.md).
- Funcionalidades de ponta a ponta: ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md).

## Tabela de rotas

Legenda de status: **ok** = funciona como a UI promete; **parcial** = funciona com lacunas relevantes; **quebrado** = a ação principal falha ou a tela não renderiza.

| Rota | Tela | Arquivo | Acesso | Status | Doc |
|---|---|---|---|---|---|
| `/login` | Login / convite | `src/pages/auth/ui/Login.tsx` | Pública (`PublicRoute`: logado é redirecionado para `/`) | parcial | [login.md](login.md) |
| `/` | Dashboard (Início) | `src/pages/dashboard/ui/Dashboard.tsx` | Privada | parcial | [dashboard.md](dashboard.md) |
| `/transactions` | Extrato completo | `src/pages/transactions/ui/TransactionsList.tsx` | Privada | ok | [transactions.md](transactions.md) |
| `/new-transaction` | Nova transação | `src/pages/transactions/ui/TransactionForm.tsx` | Privada; botão FAB oculto se `canManageTransactions=false` (rota não bloqueada) | parcial | [new-transaction.md](new-transaction.md) |
| `/edit-transaction/:id` | Editar transação | `src/pages/transactions/ui/TransactionForm.tsx` | Privada | parcial | [new-transaction.md](new-transaction.md) |
| `/import-invoice` | Importar fatura PDF | `src/pages/transactions/ui/InvoiceImport.tsx` | Privada | quebrado (usa texto mock) | [import-invoice.md](import-invoice.md) |
| `/goals` | Sonhos & Metas | `src/pages/goals/ui/Goals.tsx` | Privada; criar meta só `role=ADMIN` | parcial (import de `EmptyState` corrigido no PR #1; aporte não credita destino) | [goals.md](goals.md) |
| `/gamification` | Conquistas (gamificação) | `src/pages/gamification/ui/Gamification.tsx` | Privada | parcial | [gamification.md](gamification.md) |
| `/new-account` | Nova conta | `src/pages/accounts/ui/AccountForm.tsx` | Privada | ok | [new-account.md](new-account.md) |
| `/edit-account/:id` | Detalhe/edição de conta + extrato | `src/pages/accounts/ui/AccountForm.tsx` | Privada | parcial | [new-account.md](new-account.md) |
| `/new-credit-card` | Novo cartão | `src/pages/credit-cards/ui/CreditCardForm.tsx` | Privada | parcial (nenhum link chega aqui) | [new-credit-card.md](new-credit-card.md) |
| `/edit-credit-card/:id` | Detalhe/edição de cartão | `src/pages/credit-cards/ui/CreditCardForm.tsx` | Privada | parcial (nenhum link chega aqui) | [new-credit-card.md](new-credit-card.md) |
| `/notifications` | Notificações | `src/pages/dashboard/ui/NotificationsView.tsx` | Privada | parcial (só dados mock no demo) | [notifications.md](notifications.md) |
| `/members` | Membros da família | `src/pages/settings/ui/ManagementViews.tsx` (`MembersView`) | Privada; ações só `role=ADMIN` | parcial (sem persistência no modo real) | [members.md](members.md) |
| `/accounts` | Minhas contas | `ManagementViews.tsx` (`AccountsListView`) | Privada | parcial (link "+ Nova Conta" quebrado) | [accounts.md](accounts.md) |
| `/cards` | Cartões de crédito | `ManagementViews.tsx` (`CardsListView`) | Privada | quebrado (links para rotas inexistentes; fatura sempre 0) | [cards.md](cards.md) |
| `/categories` | Categorias | `ManagementViews.tsx` (`CategoriesView`) | Privada | parcial (modal só edita nome) | [categories.md](categories.md) |
| `/budgets` | Orçamentos mensais | `ManagementViews.tsx` (`BudgetsView`) | Privada | parcial (não persiste no modo real) | [budgets.md](budgets.md) |
| `/reports` | Relatórios avançados | `ManagementViews.tsx` (`ReportsView`) | Privada; `canViewReports` **não** é verificado | parcial (seletor de ano sem 2026) | [reports.md](reports.md) |
| `/settings` | Configurações | `ManagementViews.tsx` (`SettingsView`) | Privada | parcial (vários toggles sem efeito) | [settings.md](settings.md) |
| `/add-account`, `/add-card`, `/edit-card/:id` | — (rotas **inexistentes**, mas linkadas) | — | — | quebrado (tela totalmente em branco: nenhuma rota casa, então `Routes` não renderiza nada, nem o layout) | [cards.md](cards.md), [accounts.md](accounts.md) |

Não há rota curinga (`*`) nem página 404: URL desconhecida renderiza vazio (`src/app/App.tsx:45-75`).

**Proteção de rota:** `ProtectedRoute` só verifica `user` (`src/app/App.tsx:27-33`). Não espera `isAuthLoading`: no modo real, ao recarregar uma rota interna, o usuário é redirecionado para `/login` antes de a sessão carregar e depois para `/`. Perde o deep link.

## Mapa de navegação

```
/login ──(login ok)──> /

Nav inferior (mobile, só em / /transactions /goals /gamification):
  Início(/)  Extrato(/transactions)  [+ FAB](/new-transaction)  Sonhos(/goals)  Jogar(/gamification)

Sidebar (desktop fixa; mobile = drawer aberto pelo ☰ do header):
  Principal:      Visão Geral(/)  Extrato Completo(/transactions)
  Gerenciamento:  Membros(/members) Contas(/accounts) Cartões(/cards) Categorias(/categories)
                  Sonhos(/goals) Orçamentos(/budgets)
  Análise:        Relatórios(/reports) Financial Bonding(/gamification)
  Sistema:        Configurações(/settings)  Indicar p/ amigo (share)  Sair (logout)

Header (só nas 4 rotas-aba): ☰ | olho (ocultar saldo) | sino -> /notifications | ThemeToggle | avatar (desktop)
```

| Destino | Como se chega |
|---|---|
| `/` | Nav inferior "Início"; sidebar "Visão Geral"; voltar de quase todas as telas (`navigate('/')`); após salvar transação/conta/cartão |
| `/transactions` | Nav inferior "Extrato"; sidebar "Extrato Completo" |
| `/new-transaction` | FAB "+" da nav inferior; Quick Actions do card de saldo: "Despesa" (`?type=EXPENSE`), "Receita" (`?type=INCOME`), "Scan" (`?scan=true`) |
| `/edit-transaction/:id` | Clique em item de `/transactions` |
| `/import-invoice` | Quick Action "Fatura PDF"; Configurações > Integrações > "Importar Fatura PDF" |
| `/goals` | Nav inferior "Sonhos"; sidebar "Sonhos & Objetivos" |
| `/gamification` | Nav inferior "Jogar"; sidebar "Financial Bonding"; widget Gamificação do dashboard (oculto por padrão) |
| `/new-account` | **Nenhum link aponta para cá** (o "+ Nova Conta" de `/accounts` aponta para `/add-account`, inexistente). Só digitando a URL |
| `/edit-account/:id` | Item do widget Contas no dashboard; item de `/accounts` |
| `/new-credit-card` | **Nenhum link** (widget e `/cards` apontam para `/add-card`, inexistente) |
| `/edit-credit-card/:id` | **Nenhum link** (widget e `/cards` apontam para `/edit-card/:id`, inexistente) |
| `/notifications` | Sino do header |
| `/members` `/accounts` `/cards` `/categories` `/budgets` `/reports` `/settings` | Somente pela sidebar/drawer. `/accounts` também por "Ver Todas" no widget Contas; `/budgets` por "Gerenciar" no widget Orçamentos |

Observação: as telas de gerenciamento não têm header nem nav inferior. No mobile, a única saída é o botão voltar de cada tela.

## Glossário

| Conceito | Definição no código |
|---|---|
| **Conta** (`Account`) | Carteira de saldo: `CHECKING` (corrente), `SAVINGS` (poupança), `INVESTMENT` (investimentos), `CASH` (dinheiro). Campo `balance` é o saldo armazenado e é alterado só por `addTransaction` quando status = `COMPLETED` e não é cartão (`AppProvider.tsx:509-511`). Só `CHECKING` e `CASH` contam como "saldo líquido" no dashboard (`useFinancialStats.ts:12-14`). |
| **Cartão** (`CreditCard`) | Tem `limit`, `closingDay`, `dueDay`, `color` (gradiente Tailwind) e `linkedAccountId` (conta que paga a fatura). `currentInvoice` é campo legado sempre 0. |
| **Fatura** | Não é entidade. (1) *Fatura aberta* = soma das despesas do cartão com data após o último fechamento (`getCardStats`, `AppProvider.tsx:334-353`). (2) *Fatura fechada* = transação `EXPENSE`/`PENDING` com descrição `"Fatura <nome do cartão>"`, criada automaticamente na data de vencimento quando o fechamento passa (`AppProvider.tsx:253-330`). Pagar fatura cria uma despesa "Pagamento Fatura" e marca como concluída uma fatura pendente de mesmo valor. |
| **Transação** (`Transaction`) | `type`: `EXPENSE`, `INCOME`, `TRANSFER`. `status`: `COMPLETED` (efetivada/"Conciliado") ou `PENDING` (pendente/"Agendado"). Compra no cartão tem `creditCardId` e `accountId` = conta vinculada ao cartão. |
| **Transação provisionada / pendente** | Transação com `status: 'PENDING'`. O botão "Saldo Projetado / Saldo Atual" do dashboard (`showProvisioned`) liga/desliga a inclusão das pendentes nos totais e no saldo final. |
| **Orçamento** | Não é entidade: é o campo `budgetLimit` de uma `Category` de despesa. Gasto do mês por categoria comparado ao limite (`useFinancialStats.ts:111-142`). A UI do dashboard chama isso de "Metas do Mês". |
| **Meta / Sonho** (`Goal`) | Objetivo com `targetAmount`, `currentAmount`, `monthlyContribution`, `deadline`, `icon`. Aporte ("Investir") soma em `currentAmount` e cria uma transação `TRANSFER`. |
| **Gamificação** | `gamification.totalPoints` (+10 por qualquer `addTransaction`), `level` (fixo em 1, nunca recalculado), `currentStreak` (fixo em 0), `achievements` (3 conquistas fixas, nunca desbloqueadas), `suggestedReward` (texto do Gemini). O header mostra outro "Nível", calculado de `user.points` (sempre 0). |
| **Membros e permissões** | `User.role`: `ADMIN` ou `MEMBER`; `User.permissions`: `canManageTransactions` (só esconde o FAB) e `canViewReports` (não usado). `status: PENDING` com `inviteToken` (expira em 5 min) e `accessCode` de 6 dígitos para convites. Membros só existem no estado local (não há tabela no Supabase). |
| **Modo demo** | `VITE_IS_DEMO_MODE=true`: tudo em `localStorage`; estado inicial `INITIAL_STATE` já traz `MOCK_USER` logado, 1 conta "Carteira", 3 notificações mock e o parceiro "Sam". `VITE_SKIP_LOGIN=true` força `MOCK_USER` logado a cada carga. |

## Riscos transversais já conhecidos

- **Segurança — segredos no bundle:** `.env.example` define `VITE_BELVO_SECRET_ID`, `VITE_BELVO_SECRET_PASSWORD`, `VITE_STRIPE_SECRET_KEY`, `VITE_UPSTASH_REST_TOKEN`, `VITE_ONESIGNAL_API_KEY`, `VITE_OPENAI_API_KEY` e `VITE_GEMINI_API_KEY`. Todo `VITE_*` é embutido no JavaScript do cliente; `src/shared/config/env.ts:9-13` os referencia. A chave REST do OneSignal (`notificationService.ts:129`) e a da OpenAI (`openAIService.ts:22`) seriam enviadas pelo navegador. Severidade **alta** se preenchidas em produção.
- ~~**Tailwind v4 ignora `tailwind.config.js`**~~ **Corrigido no PR #1:** `tailwind.config.js` foi removido e `src/index.css` define os tokens `primary-*`, `success-*`, `danger-*` etc. em `@theme`.
- ~~**Dark mode segue o SO**~~ **Corrigido no PR #1:** `src/index.css:4` declara `@custom-variant dark (&:where(.dark, .dark *))`, então `dark:` segue a classe `.dark`. **Continua aberto:** os dois estados de tema concorrentes (`ThemeToggle`/`useTheme` × `settings.theme`), ver B17.
- ~~**Contraste no escuro (`dark:text-slate-800`)**~~ **Corrigido no PR #1:** não há mais ocorrências em `src/`.
- **Fuso horário (a confirmar em UTC-3):** datas de formulário viram `new Date('AAAA-MM-DD').toISOString()` (meia-noite UTC). Exibidas com `toLocaleDateString()` em UTC-3, aparecem um dia antes; lançamentos do dia 1 caem no mês anterior nos filtros mensais.
- **Modo real grava com usuário errado:** `databaseService.createAccount/createCard/createGoal/createCategory` usam `user_id = MOCK_USER.id` (`'u1'`) (`databaseService.ts:133,161,188,210`), mas `fetchAllData` filtra pelo id real do auth (`:69-78`). Contas, cartões, metas e categorias criados somem ao recarregar (ou são rejeitados por RLS — a confirmar).

## Backlog de bugs

IDs estáveis (`B1`…`B36`), usados nos relatórios e nos PRs. As linhas referem-se a `origin/main` após o merge do PR #1 (`41b0d1c`). Status: **aberto**, **corrigido em #1**, **em correção**.

| ID | Sev. | Tela | Arquivo | Descrição | Status |
|---|---|---|---|---|---|
| B1 | alta | `/goals` | `src/pages/goals/ui/Goals.tsx:3,140` | `EmptyState` usado sem import; tela quebrava sem metas | corrigido em #1 |
| B2 | alta | `/`, `/cards` | `src/widgets/DashboardWidgets.tsx:48,59`; `src/pages/settings/ui/ManagementViews.tsx:302,305` | Links para `/add-card` e `/edit-card/:id`, rotas inexistentes | aberto |
| B3 | alta | `/accounts` | `ManagementViews.tsx:275` | "+ Nova Conta" aponta para `/add-account` (rota real `/new-account`) | aberto |
| B4 | alta | `/new-transaction` | `src/app/providers/AppProvider.tsx:504-530` | `addTransaction` ignora `options.recurrence`; parcelado e fixo não geram lançamentos | aberto |
| B5 | alta | `/new-transaction` | `AppProvider.tsx:537`; `TransactionForm.tsx:250` | Transferência sem campo de destino; destino nunca creditado | aberto |
| B6 | alta | global (modo real) | `src/shared/api/databaseService.ts:133,161,188,210` | Criações com `user_id='u1'`, leitura pelo id real; dados somem | aberto |
| B7 | alta | `/new-transaction`, `/import-invoice`, `/gamification` | `src/shared/api/geminiService.ts:4` | Lê `VITE_API_KEY`, `.env.example` define `VITE_GEMINI_API_KEY` | aberto |
| B8 | alta | global (segurança) | `.env.example`; `src/shared/config/env.ts:9-13`; `notificationService.ts:129`; `openAIService.ts:22` | Segredos `VITE_*` (Belvo, Stripe, Upstash, OneSignal, OpenAI) no bundle | aberto |
| B9 | alta | `/import-invoice` | `src/pages/transactions/ui/InvoiceImport.tsx:23,37,40` | PDF ignorado (texto mock), data de hoje, conta `'a1'` fixa, sem cartão | aberto |
| B10 | alta | `/`, `/reports` | `src/shared/hooks/useFinancialStats.ts:32-46`; `AppProvider.tsx:253-330,602-621` | Cartão contado 2–3× (compra + fatura + pagamento); `TRANSFER` vira despesa | aberto |
| B11 | alta | global (demo) | `AppProvider.tsx:411-414` | Logout no demo grava `EMPTY_STATE` e apaga os dados | aberto |
| B12 | média | `/edit-transaction/:id` | `AppProvider.tsx:532-535` | Editar não recalcula saldo; não existe excluir transação | aberto |
| B13 | média | `/edit-credit-card/:id` | `AppProvider.tsx:615` | Pagamento baixa pendente "Fatura" de mesmo valor (pode ser outro cartão); parcial não baixa | aberto |
| B14 | média | `/`, `/edit-credit-card/:id` | `AppProvider.tsx:340-345` | Fatura aberta sem limite superior de data | aberto |
| B15 | média | `/cards` | `ManagementViews.tsx:312` | "Fatura Atual" usa `currentInvoice` (sempre 0) | aberto |
| B16 | média | header, `/settings` | `src/app/layouts/BaseLayout.tsx:56`; `ManagementViews.tsx:678` | `isBalanceHidden` não mascara nenhum valor | aberto |
| B17 | média | header, `/settings` | `src/shared/ui/ThemeToggle.tsx`; `src/shared/hooks/useTheme.ts`; `AppProvider.tsx:221-243` | (a) `dark:` seguia o SO: **corrigido em #1** (`src/index.css:4`). (b) Dois estados de tema concorrentes: **aberto** | aberto (parte a corrigida em #1) |
| B18 | média | global | `tailwind.config.js` (removido); `src/index.css` `@theme` | Tokens `primary-*`/`danger-*` não geravam CSS | corrigido em #1 |
| B19 | média | `/reports` | `ManagementViews.tsx:507` | Anos fixos 2023–2025; padrão é 2026 | aberto |
| B20 | média | `/categories`, `/budgets` | `ManagementViews.tsx:375-380`; `AppProvider.tsx:576` | Modal só com nome (toda nova vira despesa); `updateCategory` não persiste | aberto |
| B21 | média | `/edit-credit-card/:id` | `src/pages/credit-cards/ui/CreditCardForm.tsx:379` | Barra `fixed left-0 z-50` cobre a sidebar desktop | aberto |
| B22 | média | `/login`, `/members` | `src/pages/auth/ui/Login.tsx:53-75,223` | Convite só no `localStorage` do admin; "Link inválido" inalcançável | aberto |
| B23 | média | `/login` | `Login.tsx:354-391` | UI imita a página de login do Google | aberto |
| B24 | média | `/new-transaction` | `TransactionForm.tsx:61,84` | Formulário de edição resetado quando `transactions` muda; click de arquivo sem gesto | aberto |
| B25 | média | formulários com data | `TransactionForm.tsx:120` e análogos | `new Date('AAAA-MM-DD')` = meia-noite UTC; dia anterior em UTC-3 (a confirmar) | aberto |
| B26 | média | rotas privadas | `src/app/App.tsx:27-33` | `ProtectedRoute` ignora `isAuthLoading`; perde deep link | aberto |
| B27 | média | `/goals` | `Goals.tsx:212` | "Dica da IA" é texto fixo e falso | aberto |
| B28 | média | `/goals` | `AppProvider.tsx:588-598` | Aporte em meta não credita a conta destino | aberto |
| B29 | baixa | `/edit-account/:id` | `src/pages/accounts/ui/AccountForm.tsx:307-312` | Botões Depositar/Transferir sem ação | aberto |
| B30 | baixa | `/settings` | `ManagementViews.tsx:895` | Open Finance "Adicionar" sem `onClick`; Belvo/OneSignal/OpenAI não usados | aberto |
| B31 | baixa | `/` | `src/shared/config/constants.ts:74` | Layout padrão sem `GAMIFICATION` e sem como adicionar | aberto |
| B32 | baixa | `/gamification`, header | `Gamification.tsx:54`; `BaseLayout.tsx:69` | Nível, sequência e conquistas nunca atualizam; header calcula outro nível | aberto |
| B33 | baixa | `/` | `src/shared/hooks/useFinancialStats.ts:49,79`; `Dashboard.tsx:89` | Nome `totArthurpense` (erro de digitação), renomeado para `totalExpense` | corrigido em #1 |
| B34 | baixa | várias | `src/**/*.tsx` | ~23× `dark:text-slate-800` (texto ilegível no escuro) | corrigido em #1 |
| B35 | baixa | `/settings` | `ManagementViews.tsx:802,925` | Dias da semana por inicial ambígua; versão v1.2.0 × 1.1.8 | aberto |
| B36 | baixa | global | `src/lib/i18n.ts`; `src/shared/lib/i18n.ts:40` | Cópia morta do i18n; "Financial Bonding" sem tradução | aberto |
