# `/accounts` — Minhas Contas

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`AccountsListView`, `:271-296`) · Acesso: privada · Sem header nem nav inferior. Entradas: sidebar "Contas Bancárias" e "Ver Todas" no widget do dashboard.

## Objetivo

Listar as contas com o saldo e dar acesso ao detalhe e à criação.

## Elementos

1. ← Voltar (`navigate(-1)`) + "Minhas Contas" + link **"+ Nova Conta"** → `/add-account`.
2. Lista: bolinha do banco (letra) ou ícone (`wallet`/`account_balance`), nome, tipo (Conta Corrente / Investimento / Poupança / Dinheiro) e saldo `R$` (sem casas decimais fixas). Clicar abre `/edit-account/:id`.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Lista vazia, sem mensagem nem CTA. |
| Demo | 1 conta "Carteira" (Dinheiro, R$ 0). |

## Dados

Lê `accounts`.

## Problemas de usabilidade e bugs suspeitos

1. **"+ Nova Conta" leva a rota inexistente** `/add-account` (`:275`); a rota real é `/new-account`. É a única entrada de criação de conta do app. **Alta**.
2. Sem total consolidado e sem separação por tipo (líquido × investimento).
3. Sem estado vazio.
4. Formatação `toLocaleString('pt-BR')` sem `minimumFractionDigits` (R$ 10,5 em vez de R$ 10,50).
