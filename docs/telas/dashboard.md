# `/` — Dashboard (Início)

Arquivo: `src/pages/dashboard/ui/Dashboard.tsx` · Widgets: `src/widgets/balance-card/ui/BalanceCard.tsx`, `src/widgets/quick-actions/ui/QuickActions.tsx`, `src/widgets/DashboardWidgets.tsx` · Acesso: privada · Com header e nav inferior (mobile).

## Objetivo

Visão do mês: saldo previsto ou realizado, entradas e saídas, contas, cartões, orçamentos, despesas por categoria e nível de gamificação.

## Elementos (ordem)

1. **Seletor de mês** (`DateNavigator`, formato mês/ano) + botão **"Organizar início"** (ícone `tune`, 48 px).
2. **Cards**, na ordem de `settings.dashboardLayout` (padrão `ALL_DASHBOARD_CARDS`: Saldo, Contas, Cartões, Orçamentos, Despesas por categoria, Nível e conquistas). Mobile: pilha vertical. Desktop: grade de 8 (md) ou 12 colunas (lg); o card de saldo ocupa 2 linhas.

### Card de saldo (`BalanceCard`)
- Rótulo "Saldo previsto no fim do mês" / "Saldo realizado" + grupo **Previsto | Realizado** (`aria-pressed`; estado `showProvisioned`, padrão Previsto).
- Valor grande (`finalBalance`); vermelho se negativo. Em "Previsto" e no mês corrente: **"Disponível hoje"** = soma das contas **líquidas** (corrente e dinheiro), com o hint "Não inclui poupança nem investimentos".
- Duas caixas: **Entradas** (verde; "+ R$ x a receber" quando Previsto e há pendentes) e **Saídas** ("+ R$ x a pagar").
- **Resultado do mês** (entradas − saídas, com sinal).
- Abaixo (só no mês corrente e com `canManageTransactions`): **Quick Actions** em 4 tiles: Despesa (`/new-transaction?type=EXPENSE`), Receita (`?type=INCOME`), Escanear (`?scan=true`), Fatura (`/import-invoice`).

### Contas (`AccountsWidget`)
Título + "Ver todas" (`/accounts`). Cada conta é um link para `/edit-account/:id` com bolinha do banco, nome, tipo ("Conta corrente" ou "Outra conta") e saldo. Vazio: "Nenhuma conta cadastrada ainda." + "Adicionar conta" (`/new-account`).

### Cartões (`CreditCardsWidget`)
Título + "+ Novo cartão" (`/new-credit-card`). Carrossel (mobile) ou grade de 2 colunas: gradiente do cartão, nome, "Fatura aberta" (`getCardStats`), "Fecha d/m" e barra de uso do limite (vermelha acima de 90%). Cada cartão é um link para `/edit-credit-card/:id`. Vazio: "Nenhum cartão cadastrado ainda." + "Adicionar cartão".

### Orçamentos (`BudgetsWidget`)
Até 4 categorias com limite, ordenadas por `% usado`; barra verde, âmbar (≥ 90%) ou vermelha (≥ 100%); "R$ gasto de R$ limite · N%". Link "Ajustar" (ou "Definir" se não há nenhum) para `/budgets`.

### Despesas por categoria (`ExpensesChartWidget`)
Título "Despesas de <mês>"; rosca (Recharts) com tooltip em reais e legenda das 4 maiores. Vazio: "Sem despesas neste mês.".

### Nível e conquistas (`GamificationWidget`)
Link para `/gamification` com "Nível N" e "X pontos".

## Modal "Organizar início"

Abre pelo botão `tune`. Lista os cards visíveis (setas "Mover X para cima/baixo" e botão "Ocultar X") e os ocultos (esmaecidos, "(oculto)", botão "Mostrar X"). **Restaurar padrão** volta ao layout padrão; **Concluir** fecha. Cada alteração salva na hora (`updateDashboardLayout`); não há "cancelar". Sem nenhum card visível, mostra `EmptyState` "Nenhum card visível" com botão "Organizar início".

## Estados

| Estado | Comportamento |
|---|---|
| Sem dados | Cada widget mostra o próprio vazio (acima). Saldo, entradas e saídas em R$ 0,00. |
| Carregando | Sem esqueleto próprio; `PageFallback` cobre o carregamento do chunk. |
| Valores ocultos | Todos os valores viram `R$ •••••` (`useMoney`). |
| Demo | Conta "Carteira" (R$ 0), 3 notificações mock e o parceiro "Sam"; layout padrão com os 6 cards. |

## Regras de negócio

- Totais do mês (`computeMonthStats`, `src/shared/lib/monthStats.ts`): receita e despesa **de competência**: compra no cartão conta no dia da compra; fatura e pagamento de fatura **não** contam; `TRANSFER` não é despesa; só contam lançamentos de conta líquida ou de cartão. O **ajuste de saldo** (`adj`) conta no fluxo do mês.
- "Previsto" soma o caixa pendente (inclui faturas pendentes) até o fim do mês; "Realizado" ignora pendentes. O saldo de meses passados desfaz o que foi efetivado depois do mês.
- Despesas por categoria e orçamentos usam a mesma regra dos totais (`monthExpenses`), considerando pendentes só em "Previsto".
- Quick Actions só no mês corrente e só com `canManageTransactions`.

## Dados

Lê `accounts`, `creditCards` (com `currentInvoice` derivado), `categories`, `transactions`, `gamification`, `settings` (`dashboardLayout`, `isBalanceHidden`). Escreve: `updateDashboardLayout`.

## Cobertura e2e

`dashboard.spec.ts`: elementos principais, estados vazios de contas e cartões, navegação de mês, atalhos de ação, "Organizar início" (abrir, reordenar, fechar), saldo reflete conta/receita/despesa, contas, cartões e orçamento da categoria, ocultar valores, tema escuro, sino, cartão de nível, menu só no mobile.

## Problemas conhecidos

- `DateNavigator` usa `setMonth`: com a data em dia 29 a 31 o "próximo/anterior mês" pode pular um mês (README, R6).
- Sem outro problema aberto conhecido nesta tela.
