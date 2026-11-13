# `/categories` — Categorias

Arquivo: `src/pages/settings/ui/CategoriesView.tsx` · Acesso: privada · Sem header nem nav inferior (usa `PageHeader`). Entrada: sidebar "Categorias".

## Objetivo

Criar, editar e excluir categorias de despesa e de receita.

## Elementos (ordem)

1. `PageHeader` "Categorias".
2. **Abas** (`role=tablist`): "Despesas (N)" e "Receitas (N)".
3. Lista da aba: ícone colorido, nome, "Sem lançamentos" ou "N lançamentos", lápis "Editar categoria X" e lixeira "Excluir categoria X" (substituída por um cadeado desabilitado nas categorias padrão do modo real).
4. Botão **"Nova categoria"**.

### Modal "Nova categoria" / "Editar categoria"
Tipo (Despesa / Receita), Nome (obrigatório, até 40 caracteres), Ícone (grade de ícones) e Cor (10 cores; as cores são dados gravados na categoria). Salvar muda para a aba do tipo escolhido.

### Modal "Excluir categoria?"
- Categoria **com lançamentos**: informa quantos e pede para mudar a categoria deles antes; só botão "Entendi".
- Sem lançamentos: "será removida. Essa ação não pode ser desfeita." (Cancelar / Excluir).

## Estados

| Estado | Comportamento |
|---|---|
| Aba vazia | `EmptyState` "Nenhuma categoria de despesa/receita" + "Nova categoria". |
| Falha ao excluir | `role=alert` "Não foi possível excluir “X”. Categorias padrão não podem ser excluídas; tente de novo se o problema persistir." (o estado local é revertido). |

## Regras de negócio

- Categorias padrão (`DEFAULT_CATEGORIES`, `c1` a `c6`) existem em memória; no modo real não são excluíveis.
- `addCategory`, `updateCategory` e `deleteCategory` persistem também no modo real; `deleteCategory` é assíncrono e devolve `false` se o banco recusar.
- A contagem de uso conta todos os lançamentos com a categoria (inclusive futuros e pendentes).

## Dados

Lê `categories`, `transactions`. Escreve: `addCategory`, `updateCategory`, `deleteCategory`.

## Cobertura e2e

`management.spec.ts` (Categorias): abas, criar de despesa (aparece também no formulário de transação), criar de receita, renomear, excluir sem lançamentos, excluir com lançamentos (bloqueado), persistência.

## Problemas conhecidos

- Categorias `is_default` vindas do banco mostram o botão excluir (o banco recusa e a UI mostra a mensagem de erro) (README, N8).
- `deleteError` persiste ao trocar de aba (README, N8).
