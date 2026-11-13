# `/budgets` — Orçamentos

Arquivo: `src/pages/settings/ui/BudgetsView.tsx` · Acesso: privada · Sem header nem nav inferior (usa `PageHeader`). Entradas: sidebar "Orçamentos"; "Definir"/"Ajustar" do widget do dashboard.

## Objetivo

Definir o limite mensal de gasto por categoria de despesa e acompanhar o consumo do mês.

## Elementos (ordem)

1. `PageHeader` "Orçamentos" (voltar `navigate(-1)`) e **seletor de mês** (`DateNavigator`).
2. **Resumo** (só se há categoria com limite): "Gasto nas categorias com limite" (R$ total), "de R$ limite", "Restam R$ x" ou "Passou R$ x" e "· N categorias estouradas".
3. **Com limite**: um card por categoria com ícone, nome, "R$ gasto · Limite R$ x", barra (`progressbar`; verde, âmbar ≥ 90%, vermelha acima do limite), nota ("Restam R$ x", "N% usado · restam R$ x", "Estourou em R$ x") e botão de lápis "Editar limite de X".
4. **Sem limite**: lista das demais categorias de despesa com o gasto do mês e botão **"Definir limite"**.
5. Editor inline: campo numérico "Limite mensal (R$)" (`autoFocus`), salvar (check) e cancelar (X). Valor vazio ou ≤ 0 remove o limite.

## Estados

| Estado | Comportamento |
|---|---|
| Nenhum limite | Mensagem "Nenhuma categoria tem limite ainda. Defina um limite em uma categoria abaixo.". |
| Modo real, categorias padrão | Categorias padrão (`c1` a `c6`, só em memória) mostram "Categoria padrão" e não permitem editar o limite (não seria gravado). |
| Valores ocultos | Valores mascarados. |

## Regras de negócio

- O limite é o campo `budgetLimit` da `Category`; `updateCategory` persiste no demo (estado inteiro) e no modo real (Supabase, `budget_limit`).
- O gasto vem de `useFinancialStats(mês, false)` (só efetivados): despesas de competência do mês, sem fatura, pagamento de fatura nem transferência; compras no cartão contam no dia da compra.
- O gasto da lista "Sem limite" é casado **por nome** da categoria.

## Dados

Lê `categories`, `transactions` (via `useFinancialStats`). Escreve: `updateCategory`.

## Cobertura e2e

`management.spec.ts` (Orçamentos): resumo e limites, editar limite, persistência do limite no estado (e após reload no build), gasto aparece no orçamento e no dashboard.

## Problemas conhecidos

Nenhum conhecido nesta tela.
