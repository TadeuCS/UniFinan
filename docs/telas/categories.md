# `/categories` — Categorias

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`CategoriesView`, `:321-383`) · Acesso: privada · Sem header nem nav inferior. Entrada: sidebar.

## Objetivo

Gerenciar as categorias de despesa e receita usadas em transações, gráficos e orçamentos.

## Elementos

1. ← Voltar + "Categorias" + botão **"+ Nova"**.
2. Dois grupos, **Despesas** e **Receitas**. Cada linha mostra a bolinha colorida com ícone, o nome e uma seta; clicar abre a edição.
3. **Modal "Nova Categoria" / "Editar Categoria"**: apenas o campo **Nome** (texto, obrigatório) e o botão "Salvar" (`:375-380`).

## Regras de negócio

- Categorias padrão (`constants.ts:31-38`):
  - despesas: Alimentação (limite 1500), Moradia (2000), Transporte (500), Lazer (400), Investimentos (1000);
  - receita: Salário.
- Investimentos é do tipo despesa.
- Nova categoria: `addCategory` (grava no Supabase). Edição: `updateCategory` (**só no estado local**, sem chamada ao banco; `AppProvider.tsx:576`).

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Nunca vazio (padrões). Se um grupo ficar sem itens, o card aparece vazio. |

## Dados

Lê e escreve `categories`. Serviço: `databaseService.createCategory` (só na criação).

## Problemas de usabilidade e bugs suspeitos

1. **O modal só tem o campo Nome:** os estados de ícone, cor e tipo existem (`:326-328`), mas não há controles na UI. Toda categoria nova é criada como **Despesa**, com ícone `restaurant` e cor laranja. Não há como criar categoria de **Receita** aqui. **Média**.
2. Sem excluir categoria.
3. Edição não persiste no modo real (`AppProvider.tsx:576`).
4. Modo real: a criação grava `user_id='u1'` (`databaseService.ts:210`).
5. As constantes `AVAILABLE_ICONS`/`AVAILABLE_COLORS` estão duplicadas entre `ManagementViews.tsx:13-26` e `TransactionForm.tsx:10-18` (estas últimas sem uso).
