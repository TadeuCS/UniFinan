# `/cards` — Cartões de Crédito

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`CardsListView`, `:298-319`) · Acesso: privada · Sem header nem nav inferior. Entrada: sidebar "Cartões de Crédito".

## Objetivo

Listar os cartões com a fatura atual e dar acesso ao detalhe e à criação.

## Elementos

1. ← Voltar + "Cartões de Crédito" + link **"+ Novo Cartão"** → `/add-card`.
2. Cards com gradiente: ícone, nome em fonte mono maiúscula, "Fatura Atual" e `R$ card.currentInvoice`. Clicar → `/edit-card/:id`.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Lista vazia, sem mensagem nem CTA (que, de todo modo, estaria quebrado). |

## Dados

Lê `creditCards`.

## Problemas de usabilidade e bugs suspeitos

1. **Ambos os links levam a rotas inexistentes:** `/add-card` (`:302`) e `/edit-card/:id` (`:305`), resultando em tela totalmente em branco. Não há como criar ou abrir cartão pela UI. **Alta**.
2. **"Fatura Atual" sempre R$ 0:** usa o campo legado `currentInvoice` (sempre 0, `AppProvider.tsx:561`; `databaseService.ts:38`) em vez de `getCardStats().openInvoiceAmount`. **Média**.
3. Sem limite, uso, vencimento ou fechamento na lista.
4. Sem estado vazio.
