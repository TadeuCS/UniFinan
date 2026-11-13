# `/accounts` — Contas

Arquivo: `src/pages/settings/ui/AccountsListView.tsx` · Acesso: privada · Sem header nem nav inferior (usa `PageHeader`). Entradas: sidebar "Contas" e "Ver todas" do widget do dashboard.

## Objetivo

Listar as contas com o saldo e dar acesso ao detalhe e à criação.

## Elementos (ordem)

1. `PageHeader` "Contas": voltar (`navigate(-1)`) + botão olho ("Ocultar valores" / "Mostrar valores") que alterna `settings.isBalanceHidden`.
2. **Patrimônio total em contas**: soma de **todas** as contas (corrente, poupança, investimento, dinheiro). Apoio: "Inclui poupança e investimentos · soma de N conta(s) · cartões de crédito não entram". Vermelho se negativo.
3. Lista (cada item é link para `/edit-account/:id`): bolinha do banco (letra) ou ícone (`wallet`/`account_balance`), nome, tipo (Conta corrente, Investimento, Poupança, Dinheiro), saldo e seta.
4. Botão **"Nova conta"** (`/new-account`).

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | `EmptyState` "Nenhuma conta ainda" + "Cadastrar primeira conta". |
| Demo | 1 conta "Carteira" (Dinheiro, R$ 0). |
| Valores ocultos | Total e saldos mascarados. |

## Regras

- "Patrimônio total em contas" difere de "Disponível hoje" do dashboard (só contas líquidas: corrente e dinheiro). Ver README, Decisões.

## Dados

Lê `accounts`, `settings.isBalanceHidden`. Escreve: `toggleBalanceVisibility`.

## Cobertura e2e

`accounts.spec.ts`: lista vazia, criar conta aparece na lista e no total, ocultar valores, contas seed e total (cartões não entram). Os testes aceitam o rótulo "Patrimônio total em contas".

## Problemas conhecidos

Nenhum conhecido nesta tela.
