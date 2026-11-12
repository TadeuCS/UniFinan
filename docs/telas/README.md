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
| `/goals` | Sonhos & Metas | `src/pages/goals/ui/Goals.tsx` | Privada; criar meta só `role=ADMIN` | quebrado (falta import de `EmptyState`) | [goals.md](goals.md) |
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
- **Tailwind v4 ignora `tailwind.config.js`:** `src/index.css` só tem `@import "tailwindcss"`, sem `@config`/`@theme`. Classes `primary-*`, `secondary-*`, `danger-*`, `success-*` não geram CSS. Efeito provável (a confirmar visualmente): botões `Button variant="primary"` (`src/shared/ui/Button.tsx:67`) e o FAB da nav inferior (`BaseLayout.tsx:95`) ficam com texto branco sem fundo.
- **Dark mode:** sem `@custom-variant dark`, as classes `dark:` seguem `prefers-color-scheme` do SO, não a classe `.dark`. Os dois toggles de tema só afetam o CSS inline de `index.html` (`html.dark body`) e `.dark .skeleton`.
- **Contraste no escuro:** ~23 ocorrências de `dark:text-slate-800` (texto quase preto sobre fundo escuro), p.ex. `BalanceCard.tsx:30,59,73`, `Modal.tsx:28`, `Goals.tsx:174,233,256`.
- **Fuso horário (a confirmar em UTC-3):** datas de formulário viram `new Date('AAAA-MM-DD').toISOString()` (meia-noite UTC). Exibidas com `toLocaleDateString()` em UTC-3, aparecem um dia antes; lançamentos do dia 1 caem no mês anterior nos filtros mensais.
- **Modo real grava com usuário errado:** `databaseService.createAccount/createCard/createGoal/createCategory` usam `user_id = MOCK_USER.id` (`'u1'`) (`databaseService.ts:133,161,188,210`), mas `fetchAllData` filtra pelo id real do auth (`:69-78`). Contas, cartões, metas e categorias criados somem ao recarregar (ou são rejeitados por RLS — a confirmar).
