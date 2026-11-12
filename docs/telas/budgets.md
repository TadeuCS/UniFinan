# `/budgets` — Orçamentos Mensais

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`BudgetsView`, `:385-418`) · Acesso: privada · Sem header nem nav inferior. Entradas: sidebar "Orçamentos" e "Gerenciar" no widget "Metas do Mês" do dashboard.

## Objetivo

Definir o limite mensal de gasto por categoria de despesa.

## Elementos

1. ← Voltar + "Orçamentos Mensais".
2. Lista das categorias de despesa: ícone, nome, "Meta atual: R$ x" e botão lápis.
3. Edição inline: input `number` (largura 80px, `autoFocus`) + botão ✓ salva `budgetLimit = parseFloat || 0`.

## Regras de negócio

- O orçamento é `Category.budgetLimit`. Limite 0 remove a categoria do widget do dashboard.
- Cálculo de consumo (no dashboard, não aqui): despesas do mês da categoria / limite (`useFinancialStats.ts:111-142`).

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Sem categorias de despesa = card vazio. |

## Dados

Lê e escreve `categories` via `updateCategory`, **sem persistência no Supabase**.

## Problemas de usabilidade e bugs suspeitos

1. **Não mostra quanto já foi gasto** nem a % do mês: só o limite. O consumo aparece apenas no dashboard. **Média**.
2. Não persiste no modo real (`AppProvider.tsx:576`). **Média**.
3. Sem cancelar a edição (só salvar); Enter não salva; input de 80px é estreito para valores de 5 dígitos ou mais.
4. Rótulo "Meta atual" conflita com "Metas/Sonhos" (`Goal`). O widget do dashboard chama orçamentos de "Metas do Mês".
5. Botão ✓ sem `aria-label`.
