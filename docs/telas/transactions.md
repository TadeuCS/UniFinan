# `/transactions` — Extrato

Arquivo: `src/pages/transactions/ui/TransactionsList.tsx` · Acesso: privada · Com header e nav inferior (mobile).

## Objetivo

Listar as transações agrupadas por dia, com busca, filtros e totais.

## Elementos (ordem)

1. Título **"Extrato Completo"** (`t('transactions.title')`, traduzido) e botão de filtros (`filter_list`; `aria-label` "Filtrar transações, N filtros ativos"; mostra o contador).
2. **Período**: por padrão o mês corrente (`DateNavigator` mínimo + "Ver tudo"); em "Todo o período" aparece "Ver por mês"; com De/Até preenchidos mostra "Período personalizado (De/Até)" (o seletor de mês é ignorado).
3. **Busca** (`type=search`, "Buscar transações"): descrição ou valor.
4. **Chips de tipo** (`aria-pressed`): Todas, Entradas, Saídas, Pendentes (com contador de pendentes).
5. **Chips de filtros ativos** (um por filtro do modal; clicar remove) e "Limpar".
6. **Totais**: "Entradas no mês/período" e "Saídas no mês/período" (só se houver transações).
7. **Lista** agrupada por dia (`Hoje, 12 nov`, `Ontem, ...`, `Qua, ...`) com o líquido do dia. Cada linha é um botão: ícone da categoria (`swap_horiz` em transferência, `receipt_long` em fatura, `credit_score` em pagamento de fatura), descrição, selo "Pendente", linha de apoio ("Conta · Categoria", "Cartão X · Categoria" ou "Origem → Destino") e valor (`+` entrada, `−` saída, sem sinal em transferência).

### Modal de filtros ("Filtros")
De, Até, Descrição, Status (Todos, Conciliado, Pendente), Categoria, Conta (casa conta de origem **ou** destino), Valor mínimo, Valor máximo. Botões Limpar e Aplicar (os filtros valem na hora; Aplicar só fecha).

## Estados

| Estado | Comportamento |
|---|---|
| Carregando | `SkeletonTransactionList` (5 linhas) enquanto `isTransactionsLoading` (modo real). |
| Sem nenhuma transação | `EmptyState` "Nenhuma transação ainda" + botão "Nova transação". |
| Sem resultado | `EmptyState` "Nenhuma transação encontrada" + "Limpar filtros" ou "Ver tudo". |
| Valores ocultos | Todos os valores mascarados. |

## Regras de negócio

- Os totais e o líquido do dia contam só lançamentos **efetivados**, sem `TRANSFER` e sem fatura/pagamento de fatura (memo). Compras no cartão aparecem na lista e entram nos totais; o ajuste de saldo também conta.
- Ordenação: dia decrescente, depois pelo horário armazenado.
- Datas lidas com `dayOf` (dia local pretendido), sem erro de fuso.
- Clicar numa linha abre `/edit-transaction/:id`.

## Dados

Lê `transactions`, `categories`, `accounts`, `creditCards`, `isTransactionsLoading`. Não escreve.

## Cobertura e2e

`transactions.spec.ts`: vazio, estado vazio leva à nova transação, lista agrupada com totais, linha acessível por teclado, busca, chips Entradas/Saídas/Todas, modal de filtros (valor mínimo, Esc), clique abre edição. `transaction-form.spec.ts`: criar, editar e excluir refletem no extrato.

## Problemas conhecidos

- Com período De/Até ativo e sem resultado, a mensagem ainda diz "Navegue pelos meses" (README, N7).
- Só o título e os filtros usam i18n (README, R13).
