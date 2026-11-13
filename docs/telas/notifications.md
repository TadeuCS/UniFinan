# `/notifications` — Notificações

Arquivo: `src/pages/dashboard/ui/NotificationsView.tsx` · Acesso: privada · Sem header global nem nav inferior. Entrada: sino do header e item "Notificações" da sidebar.

## Objetivo

Listar avisos, filtrar não lidos e marcar como lidos.

## Elementos (ordem)

1. Voltar (`navigate('/')`) + título "Notificações".
2. Filtro `Todas` / `Não lidas (N)` (`aria-pressed`) e **"Marcar todas como lidas"** (desabilitado sem não lidas).
3. Lista agrupada por dia ("Hoje", "Ontem" ou data por extenso), do mais novo ao mais antigo. Cada item: ícone por tipo (`ALERT` aviso, `TIPS` dica, `SYSTEM`), título, horário (omitido quando a data só tem o dia), mensagem, botão **"Marcar como lida"** e ponto "Não lida".

## Estados

| Estado | Comportamento |
|---|---|
| Sem notificações | `EmptyState` "Nenhuma notificação" ("Avisos de faturas, orçamentos e metas aparecem aqui."). |
| Filtro "Não lidas" sem itens | "Tudo em dia". |
| Demo | 3 notificações mock ("Meta Atingida!", "Fatura Fechada", "Dica do dia"). |

## Dados

Lê `notifications`. Escreve: `markNotificationAsRead` (só estado local). O sino do header e a sidebar usam o mesmo contador.

## Cobertura e2e

`notifications.spec.ts`: estado vazio, lista e filtro, marcar todas, marcar uma, sino atualiza o nome acessível, voltar leva ao dashboard.

## Problemas conhecidos

- **Nada gera notificações**: só existem os mocks do demo; no modo real a lista é sempre vazia (não há tabela nem serviço de push ativo). As preferências de lembrete em Configurações só são salvas.
