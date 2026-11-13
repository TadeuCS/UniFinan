# `/new-credit-card` e `/edit-credit-card/:id` — Cartão (cadastro, fatura e pagamento)

Arquivo: `src/pages/credit-cards/ui/CreditCardForm.tsx` · Acesso: privada · Sem header global nem nav inferior.

## Objetivo

Cadastrar e editar um cartão; no detalhe, acompanhar a fatura, pagar (total ou parcial), ver o histórico e editar lançamentos do cartão.

## Elementos (ordem)

1. Cabeçalho: "Voltar para cartões" (`/cards`) e título "Novo cartão de crédito" / "Detalhes do cartão".
2. **Prévia do cartão** (`role=img`): gradiente, nome, "Fatura aberta R$ x", "Limite", "Fecha dia X · Vence dia Y".
3. **Card "Fatura"** (só no detalhe): rótulo "Fatura a pagar" (com selo "Fechada") se há fatura pendente, senão "Fatura aberta"; valor da fatura pendente mais antiga ou da aberta; "Vence em <data>" (+ "mais N fatura(s) pendente(s)") ou "Nenhuma fatura fechada pendente. A fatura aberta fecha no dia X."; botão **"Pagar fatura"** (ou "Lançar pagamento" sem fatura fechada), desabilitado sem conta corrente/poupança.
4. **Formulário**: Apelido do cartão, Cor (8 gradientes, `aria-pressed`), Limite total (R$), Dia de fechamento e Dia de vencimento (1 a 31), **Conta que paga a fatura** (só contas corrente e poupança; sem elas mostra alerta para criar uma conta). Botão "Cadastrar cartão" / "Salvar alterações".
5. **Histórico de faturas** (só no detalhe): barras dos últimos 12 meses (compra após o dia de fechamento vai para a fatura do mês seguinte). Vazio: "Sem histórico de faturas.".
6. **Lançamentos no cartão** (só no detalhe): lista de compras (data, parcela "i/N"); clique abre o modal "Editar lançamento". Vazio: "Nenhuma compra neste cartão" + "Nova compra".

### Modal "Pagar fatura"
Texto com a fatura mais antiga em aberto e o vencimento (ou "Não há fatura fechada pendente. Informe o valor do pagamento."), Select "Pagar com a conta" (conta vinculada por padrão), "Valor do pagamento (R$)" (padrão: valor da fatura mais antiga), aviso de **pagamento parcial** ("restam R$ x em aberto nesta fatura") e "Data do pagamento". Erros: "Escolha a conta de pagamento.", "Informe um valor maior que zero.".

### Modal "Editar lançamento"
Descrição, Valor, Data; Salvar chama `updateTransaction` (recalcula a fatura).

## Estados

| Estado | Comportamento |
|---|---|
| Cartão inexistente (`/edit-credit-card/<id inválido>`) | Volta para `/cards`. |
| Validação | "Informe o apelido do cartão.", "Informe um limite maior que zero.", "Escolha a conta que paga a fatura. Crie uma conta corrente ou poupança antes." |

## Regras de negócio

- Salvar chama `addCreditCard` / `updateCreditCard` e navega para `/cards`. `currentInvoice` é derivado no provider.
- **Fechamento automático**: ao abrir o app e quando mudam cartões ou transações, `computeInvoiceBills` cria a fatura "Fatura <cartão>" (`PENDING`, `categoryId 'bill'`, `invoiceCardId`) no vencimento de cada ciclo já fechado, com a soma das compras do ciclo, na conta vinculada (ou a 1ª conta). Não duplica.
- **Pagamento** (`payCreditCardInvoice`): cria despesa "Pagamento Fatura <cartão>" (`categoryId 'pay'`, efetivada) que debita a conta; baixa as faturas pendentes **só do mesmo cartão**, da mais antiga para a mais nova; a última coberta em parte tem o valor reduzido e continua pendente. Guarda o log (`settledBills`) no pagamento.
- **Estorno**: excluir o pagamento (em `/edit-transaction/:id`) ou mudá-lo para "pendente" reabre as faturas baixadas.
- Datas gravadas com `localDateToStorageISO`.

## Dados

Lê `accounts`, `creditCards`, `transactions`, `getCardStats`. Escreve: `addCreditCard`, `updateCreditCard`, `payCreditCardInvoice`, `updateTransaction`.

## Cobertura e2e

`credit-cards.spec.ts`: formulário carrega com labels e prévia, sem conta orienta a cadastrar, criar vinculado a conta, persiste, link abre edição, renomear, compra entra na fatura atual, barra de ações fixa não cobre a sidebar (desktop). A regra de pagamento parcial e estorno tem só verificação unitária (sem e2e).

## Problemas conhecidos

- Não há exclusão de cartão (README, R4).
- No modo real, `invoice_card_id` e `settled_bills` não são gravados (migração SQL pendente, README, R2).
