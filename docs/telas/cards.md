# `/cards` — Cartões de crédito

Arquivo: `src/pages/settings/ui/CardsListView.tsx` · Acesso: privada · Sem header nem nav inferior (usa `PageHeader`). Entrada: sidebar "Cartões".

## Objetivo

Listar os cartões com fatura aberta, vencimento e uso do limite.

## Elementos (ordem)

1. `PageHeader` "Cartões de crédito": voltar + botão "Importar fatura em PDF" (`/import-invoice`).
2. **Faturas abertas (<mês>)**: soma de `currentInvoice` (fatura aberta derivada) de todos os cartões.
3. Lista: cada cartão é link para `/edit-credit-card/:id` com gradiente, nome, "Fatura atual", barra de uso do limite (`progressbar`; âmbar a partir de 90%), "Fecha d mês · Vence d mês" e "Limite R$ x".
4. Botão **"Novo cartão"** (`/new-credit-card`).

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | `EmptyState` "Nenhum cartão ainda" + "Cadastrar primeiro cartão". |
| Valores ocultos | Valores mascarados. |

## Regras

- Fatura atual = compras do ciclo atual (com limite superior de data), não o campo legado.
- Datas de fechamento e vencimento vêm de `getCardStats`.

## Dados

Lê `creditCards` (com `currentInvoice` derivado) e `getCardStats`. Não escreve.

## Cobertura e2e

`credit-cards.spec.ts`: lista vazia, criar cartão aparece em `/cards`, persiste, link abre a edição, "Novo cartão", compra entra na fatura atual, importar fatura a partir de `/cards`.

## Problemas conhecidos

Não há exclusão de cartão (README, R4).
