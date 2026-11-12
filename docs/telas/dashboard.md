# `/` — Dashboard (Início)

Arquivos: `src/pages/dashboard/ui/Dashboard.tsx`, `src/widgets/balance-card/ui/BalanceCard.tsx`, `src/widgets/quick-actions/ui/QuickActions.tsx`, `src/widgets/DashboardWidgets.tsx`, `src/shared/hooks/useFinancialStats.ts`. Acesso: privada. Tem header e nav inferior.

## Objetivo

Visão do mês: saldo atual ou projetado, entradas e saídas, atalhos de lançamento, contas, cartões, orçamentos e despesas por categoria.

## Elementos (ordem de cima para baixo)

### Barra de período (`Dashboard.tsx:75-102`)
- Botões ‹ e › trocam o mês (`selectedDate`, estado local que volta ao mês atual ao sair da tela).
- Rótulo "mês de ano" (`pt-BR` fixo) e selo "Mês Atual" quando aplicável.
- Botão `tune` abre o modal **"Organizar Dashboard"** (ver [layout-global.md](layout-global.md#modal-organizar-dashboard)).

### Cards (ordem = `settings.dashboardLayout`, padrão `BALANCE, ACCOUNTS, CREDIT_CARDS, BUDGETS, EXPENSES_CHART`)

Mobile: pilha vertical. Desktop: grade de 8/12 colunas com larguras fixas por card (`:128-138`).

**BALANCE — Card de saldo** (`BalanceCard.tsx`)
- Botão-rótulo "SALDO PROJETADO" ou "SALDO ATUAL" com ícone de olho: alterna `showProvisioned` (estado local, padrão `true`).
- Valor grande `R$ finalBalance` (vermelho se negativo).
- "Disponível hoje: R$ X" (só projetado + mês atual).
- Duas colunas: **Entradas** (`totalIncome`, mais "(+N pendente)") e **Saídas** (`totalExpense`, mais "(+N pendente)").
- Faixa "Resultado ±R$ balanceResult" (verde ou vermelha).
- **Quick Actions** (só no mês atual), 4 atalhos: Despesa (`/new-transaction?type=EXPENSE`), Receita (`?type=INCOME`), Scan (`?scan=true`), Fatura PDF (`/import-invoice`).

**ACCOUNTS — Contas** (`DashboardWidgets.tsx:11-37`)
- Título "Contas" + link "Ver Todas" (`/accounts`). Carrossel horizontal (mobile) ou lista (desktop).
- Cada item: bolinha com a letra do banco, nome truncado em 80px, tipo ("Corrente" ou "Outra") e saldo em notação compacta. Clicar abre `/edit-account/:id`.
- Sem contas: só o título, sem estado vazio nem CTA.

**CREDIT_CARDS — Cartões** (`:40-90`)
- Some por completo se não há cartões (`return null`), sem CTA para criar o primeiro.
- Título "Cartões" + link "+ Novo" → `/add-card` (**rota inexistente**).
- Cada cartão: gradiente da cor, nome, "Fatura Aberta" (`getCardStats().openInvoiceAmount`), "Fecha d/m", barra de uso do limite (vermelha acima de 90%). Clicar → `/edit-card/:id` (**rota inexistente**).

**BUDGETS — "Metas do Mês"** (`:93-135`)
- Some se nenhuma categoria de despesa tem `budgetLimit > 0`.
- Link "Gerenciar" → `/budgets`. Até 4 categorias, ordenadas por % gasto. Barra verde, amarela (>80%) ou vermelha (≥100%); "R$ gasto de limite".

**EXPENSES_CHART — "Despesas de <mês>"** (`:151-195`)
- Rosca (Recharts) por categoria, tooltip em R$, legenda com as 4 maiores.
- Vazio: "Sem dados." com ícone.

**GAMIFICATION** (`:198-215`)
- Nível e pontos; link para `/gamification`. **Não está no layout padrão** e não há como adicioná-lo.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio (usuário novo) | Card de saldo com zeros, Contas sem itens, Cartões e Orçamentos ocultos (orçamentos aparecem porque as categorias padrão têm limite), gráfico "Sem dados.". Não há onboarding. |
| Carregando | Não há skeleton no dashboard. |
| Erro | Não tratado. |
| Demo | 1 conta "Carteira" (CASH, R$ 0), sem transações. |

## Regras de negócio e cálculos (`useFinancialStats.ts`)

- **Saldo líquido atual** = soma de `balance` das contas `CHECKING` e `CASH` (`:11-15`). Poupança e investimento ficam de fora.
- **Transações do mês** = data entre o dia 1 e o último dia do mês, **só em contas líquidas** (`:32-35`). Compras no cartão entram porque `accountId` = conta vinculada.
- Realizado = status `COMPLETED`; pendente = `PENDING`. Tudo que não é `INCOME` conta como despesa, inclusive `TRANSFER` (`:41`, `:44`).
- `totalIncome` = realizado + (pendente se projetado); `totArthurpense` (nome com erro de digitação, ver abaixo) = idem para despesas; `balanceResult` = diferença.
- `finalBalance`:
  - mês atual + projetado: `saldoLíquido + pendIncome − pendExpense`;
  - mês atual sem projetado: `saldoLíquido`;
  - outros meses: soma histórica de todas as transações `COMPLETED` anteriores + resultado do mês (`:59-69`). Ignora o saldo inicial das contas, então diverge do saldo real.
- Gráfico e orçamentos: despesas do mês em **qualquer** conta, com status concluído (ou pendente, se projetado).

## Dados

Lê `accounts`, `transactions`, `categories`, `creditCards`, `gamification`, `settings.dashboardLayout`. Escreve `settings.dashboardLayout`.

## Problemas de usabilidade e bugs suspeitos

1. **Links de cartão quebrados:** "+ Novo" → `/add-card` (`DashboardWidgets.tsx:48`) e card → `/edit-card/:id` (`:59`). As rotas reais são `/new-credit-card` e `/edit-credit-card/:id`. Tela em branco. **Alta**.
2. **Gastos no cartão contados várias vezes:** cada compra entra em "Saídas" (conta vinculada, `COMPLETED`). A fatura automática "Fatura X" (`PENDING`) entra de novo como pendente. Depois do pagamento, "Pagamento Fatura" e a fatura concluída entram mais duas vezes. **Alta**.
3. Transferências e aportes em metas contam como "Saídas" (`useFinancialStats.ts:41`), e o destino nunca é creditado.
4. `monthStats.totArthurpense` (`Dashboard.tsx:111`; definido em `useFinancialStats.ts:49,79`): erro de digitação no nome ("totalExpense" com "Arthur" colado). Hoje funciona porque o hook exporta o mesmo nome, mas confunde manutenção e buscas. **Baixa**.
5. O olho do card de saldo é o toggle projetado/atual, enquanto o olho do header é "ocultar saldo" (que não oculta nada). Dois olhos com significados diferentes.
6. Saldo de meses passados ignora o saldo inicial das contas (`:61-69`), então o número não é confiável.
7. Widget Contas mostra "Outra" para Poupança, Investimento e Dinheiro (`DashboardWidgets.tsx:28`).
8. Valores e datas com `pt-BR` fixo; textos fixos sem i18n.
9. Widget de gamificação inacessível pelo layout padrão (`constants.ts:74`).
10. `DateNavigator` é redeclarado dentro do render e sombreia o import de `@shared/ui` (`Dashboard.tsx:4,75`): componente recriado a cada render. **Baixa**.
11. Contraste: rótulos "Entradas", "Saídas" e "Saldo" com `dark:text-slate-800` (`BalanceCard.tsx:30,59,73`).
12. Filtro mensal sensível a fuso: lançamentos do dia 1 podem cair no mês anterior em UTC-3 (a confirmar).
