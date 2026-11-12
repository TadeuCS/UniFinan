# `/import-invoice` — Importar fatura PDF

Arquivo: `src/pages/transactions/ui/InvoiceImport.tsx` · Acesso: privada · Sem header nem nav inferior.

## Objetivo (prometido)

Enviar o PDF da fatura do cartão, extrair os lançamentos com IA e confirmá-los um a um.

## Elementos

1. ← Voltar (`navigate('/')`) + título "Importar Fatura".
2. Área tracejada: ícone `upload_file`, texto "Selecione o PDF da sua fatura." e botão-label "Escolher Arquivo" (mostra o nome do arquivo depois de escolhido). Input `accept=".pdf"`.
3. Botão **"Processar Fatura"** (só com arquivo escolhido e antes de haver itens); vira "Analisando via IA..." durante o processamento.
4. Lista **"Itens Encontrados"**: descrição, "R$ valor - categoria sugerida" e botão ✓ (confirma o item, que sai da lista).

## Estados

| Estado | Comportamento |
|---|---|
| Inicial | Só a área de upload. |
| Processando | Botão desabilitado com texto alterado. |
| Erro da IA | Silencioso: cai em 2 itens fixos de exemplo (`:25-28`). |
| Concluído | Quando todos os itens são confirmados, volta a mostrar "Processar Fatura" com o mesmo arquivo. |

## Regras de negócio

- **O PDF não é lido.** O código envia ao Gemini uma string fixa: `"DATA 2024-05-20 UBER R$ 25,00 ... DATA 2024-05-21 IFOOD R$ 50,00"` (`:23-24`).
- Se a IA não devolver nada, usa itens mock "Uber Trip 25,00" e "Ifood Burger 55,00".
- Confirmar item (`:32-43`): `addTransaction` do tipo `EXPENSE`, status `COMPLETED`, **data = agora** (ignora a data extraída), categoria por `includes` no nome (ou a 1ª categoria), **`accountId: 'a1'` fixo** e **sem `creditCardId`**.

## Dados

Escreve `transactions`, `accounts.balance` (debita a conta `a1`, se existir) e `gamification.totalPoints`. Serviço: `geminiService.analyzeInvoicePDF`.

## Problemas de usabilidade e bugs suspeitos

1. **Funcionalidade simulada:** o arquivo escolhido é ignorado (`:21-24`). **Alta**.
2. Lançamentos vão para a conta fixa `'a1'` (`:40`), que só existe no demo ("Carteira"). No modo real fica uma transação órfã. Também não ficam vinculados a nenhum cartão, então debitam saldo como se fossem à vista. **Alta**.
3. A data da compra é descartada (`:37`).
4. Sem "confirmar todos", sem editar item, sem descartar item, sem escolher cartão ou conta.
5. A falha da IA é mascarada por dados falsos, e o usuário pode importar "Uber Trip" sem perceber.
6. Botão ✓ só com ícone; o rótulo existe apenas em `aria-label`.
