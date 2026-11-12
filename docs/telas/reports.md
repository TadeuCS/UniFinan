# `/reports` — Relatórios Avançados

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`ReportsView`, `:420-579`) · Acesso: privada. A permissão `canViewReports` **não é verificada**. Sem header nem nav inferior. Entrada: sidebar.

## Objetivo

Analisar receitas e despesas de um mês: totais, fluxo diário e distribuição por categoria.

## Elementos

1. ← Voltar + "Relatórios Avançados".
2. Filtros: select de **mês** (janeiro–dezembro, `pt-BR`) e select de **ano** (2023, 2024, 2025, fixos).
3. Três cards: **Receitas**, **Despesas**, **Saldo** (notação compacta).
4. **"Fluxo Diário"**: barras empilhadas por dia (receita verde, despesa vermelha), com tooltip em R$.
5. **"Despesas por Categoria"** (só se houver dados): rosca + legenda das 5 maiores com %.

## Regras de negócio

- Considera só transações `COMPLETED` do mês e ano escolhidos, em **todas** as contas, inclusive cartão.
- Transferências não entram nos totais.
- O estado `filterType` (ALL/EXPENSE/INCOME) existe (`:424`), mas não há controle na UI.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Cards em R$ 0, gráfico diário com barras zeradas e seção de categoria oculta. Sem mensagem. |

## Dados

Lê `transactions`, `categories`.

## Problemas de usabilidade e bugs suspeitos

1. **Ano atual ausente:** as opções são `[2023, 2024, 2025]` (`:507`), mas o estado inicial é o ano corrente (2026). O select mostra um valor inválido (o navegador exibe a 1ª opção, a confirmar) e não dá para voltar a 2026 depois de trocar. **Média**.
2. Despesas do cartão são contadas junto com a fatura e o pagamento (a mesma dupla contagem do dashboard).
3. Sem comparativo entre meses, sem exportação; filtro de tipo sem UI.
4. Percentual da legenda divide por `totals.expense`; se as despesas somarem 0 (valores zerados), o resultado é `NaN%` (`:570`).
5. Nome "Relatórios Avançados" promete mais do que entrega.
