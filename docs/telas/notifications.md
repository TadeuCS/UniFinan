# `/notifications` — Notificações

Arquivo: `src/pages/dashboard/ui/NotificationsView.tsx` · Acesso: privada · Sem header nem nav inferior. Entrada: sino do header (com ponto vermelho se há não lidas).

## Objetivo

Listar alertas e dicas do app e marcá-los como lidos.

## Elementos

1. ← Voltar (`/`) + título "Notificações".
2. Chips de filtro: **Todas**, **Não lidas**, **Últimos 7 dias**.
3. Lista ordenada por data decrescente. Cada item tem ícone (`warning` vermelho para `ALERT`, `tips_and_updates` azul para os demais), título, mensagem e data. Não lidas têm borda esquerda colorida.
4. Clicar marca como lida (`markNotificationAsRead`). Não há navegação para o contexto.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Ícone `notifications_off` + "Nenhuma notificação encontrada.". |
| Demo | 3 notificações mock (`constants.ts:53-57`): "Meta Atingida!", "Fatura Fechada", "Dica do dia", com datas da carga inicial. |
| Modo real | Sempre vazio: nenhum código cria notificações, e não existe tabela de notificações. |

## Dados

Lê e escreve `notifications` (só no estado local). Nenhum serviço.

## Problemas de usabilidade e bugs suspeitos

1. **Nenhuma notificação é gerada pelo app** (fatura, orçamento estourado, metas). As preferências em `/settings` não têm efeito, e o OneSignal nunca é inicializado. **Média**.
2. Sem "marcar todas como lidas" e sem excluir.
3. Chips sem estilo escuro (`bg-slate-100 text-slate-800` sem `dark:`, `:33-35`).
4. Item clicável é `div` sem papel de botão; botão voltar sem `aria-label` (`:28`).
5. As notificações mock dizem "Meta ... 50%" e "fatura do Nubank" mesmo sem meta ou cartão cadastrados (dados falsos).
