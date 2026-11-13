# `/reports` — Relatórios avançados (tela)

Arquivo: `src/pages/settings/ui/ReportsView.tsx` · Acesso: privada (`canViewReports` **não** é verificado) · Sem header nem nav inferior (usa `PageHeader`). Entrada: sidebar "Relatórios".

## Objetivo

Totais, fluxo e despesas por categoria por mês ou por ano.

## Elementos (ordem)

1. `PageHeader` "Relatórios".
2. `SegmentedControl` **Mês | Ano**.
3. Seletores **Mês** (só no modo Mês) e **Ano**. Os anos vêm dos lançamentos + o ano corrente + o anterior (ordem decrescente), e o ano corrente é o padrão.
4. Três cards: **Entradas**, **Saídas**, **Resultado**.
5. **Fluxo diário** (modo Mês, 1 a 31) ou **Fluxo mensal** (modo Ano, jan a dez): barras de entradas e saídas (Recharts) com tooltip em reais.
6. **Despesas por categoria**: rosca e lista das 5 maiores com o percentual sobre as saídas.

## Estados

Sem dados no período: `EmptyState` "Sem lançamentos efetivados neste período" ("Escolha outro período ou registre uma transação."); os 3 cards mostram R$ 0.

## Regras de negócio

- Só lançamentos **efetivados** (`COMPLETED`) que contam como fluxo (`countsAsFlow`): sem transferências, faturas e pagamentos de fatura; compras no cartão contam no dia da compra; o ajuste de saldo conta.
- Datas por `dayOf` (dia local pretendido).

## Dados

Lê `transactions`, `categories`, `accounts`. Não escreve.

## Cobertura e2e

`management.spec.ts` (Relatórios): carrega com filtros e estado vazio, seletor de ano inclui o ano corrente e o seleciona por padrão, transação do mês corrente aparece nos totais.

## Problemas conhecidos

`canViewReports` é ignorado: qualquer membro acessa os relatórios (README, R10).
