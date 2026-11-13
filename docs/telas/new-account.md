# `/new-account` e `/edit-account/:id` — Conta (formulário, detalhe e extrato)

Arquivo: `src/pages/accounts/ui/AccountForm.tsx` · Acesso: privada · Sem header global nem nav inferior.

## Objetivo

Criar uma conta; ver o saldo e o extrato de uma conta; editar nome, tipo, banco e saldo; excluir.

## Modo criação (`/new-account`)

Formulário aberto desde o início, título "Nova conta", "Voltar para contas" (`/accounts`).

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Tipo de conta | 4 botões `role=radio`: Corrente, Poupança, Investimento, Dinheiro | sim (padrão Corrente) | Escolher Dinheiro limpa o banco. |
| Banco | grade de 9 bancos (`BANK_PROVIDERS`) | não | Oculto para Dinheiro. Escolher um banco preenche o nome se estiver vazio ou genérico. |
| Nome da conta | texto | sim | "Informe o nome da conta." |
| Saldo inicial (R$) | número | sim | Pode ser negativo; "Informe o saldo inicial." |

Botão "Criar conta": `addAccount` e navega para `/accounts`.

## Modo detalhe (`/edit-account/:id`, formulário fechado)

- Cabeçalho: voltar, bolinha do banco, nome.
- **Cartão de saldo**: "Saldo atual · <tipo>" e 3 ações: **Depositar** (`/new-transaction?type=INCOME&accountId=<id>`), **Transferir** (`?type=TRANSFER&accountId=<id>`) e **Editar** (abre o formulário).
- **Extrato da conta**: busca "Buscar nesta conta...", lançamentos agrupados por dia ("Hoje", "Ontem" ou data por extenso) com rótulo (Entrada, Saída, Transferência enviada/recebida), selo "Agendado" para pendentes e valor com sinal. Entram lançamentos em que a conta é origem **ou destino**, **sem** compras de cartão e **sem** faturas memo.
- Vazio: "Nenhuma movimentação nesta conta" + "Nova transação"; busca sem resultado: "Nenhuma transação encontrada".

## Modo edição (formulário aberto em `/edit-account/:id`)

Mesmos campos; "Saldo atual (R$)". **Alterar o saldo não sobrescreve**: `updateAccount` mantém o saldo e cria um lançamento **"Ajuste de saldo"** (`categoryId 'adj'`, receita ou despesa pela diferença, data de hoje) para o extrato continuar batendo. O ajuste conta no fluxo do mês, mas **não dá pontos, sequência nem conquistas** (README, Decisões). "Cancelar edição" restaura os valores.

### Excluir conta
Botão "Excluir conta" (zona de exclusão) abre o modal de confirmação: "Os N lançamentos desta conta serão apagados permanentemente. Transferências recebidas de outras contas continuam registradas na conta de origem." `removeAccount` reabre faturas baixadas por pagamentos removidos, devolve aportes às metas e apaga os lançamentos da conta. **Bloqueada** enquanto a conta pagar a fatura de algum cartão (mensagem com os nomes dos cartões).

## Estados

| Estado | Comportamento |
|---|---|
| Conta inexistente (`/edit-account/<id inválido>`) | Volta para `/accounts`. |
| Erro de validação | `role=alert` com ícone. |

## Dados

Lê `accounts`, `transactions`, `creditCards`. Escreve: `addAccount`, `updateAccount`, `addTransaction` (ajuste), `removeAccount`. No modo real grava no Supabase com o `user_id` da sessão.

## Cobertura e2e

`accounts.spec.ts`: formulário carrega, não cria sem nome, criar, persistir, detalhe, renomear, depositar, transferir, ajuste sem pontos, excluir com confirmação, excluir bloqueado por cartão, conta inexistente.

## Problemas conhecidos

Nenhum conhecido nesta tela.
