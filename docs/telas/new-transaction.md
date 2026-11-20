# `/new-transaction` e `/edit-transaction/:id` — Formulário de transação

Arquivo: `src/pages/transactions/ui/TransactionForm.tsx` · Acesso: privada. Sem header global nem nav inferior; tela cheia com cabeçalho próprio.

Parâmetros de URL (só na criação): `?type=EXPENSE|INCOME|TRANSFER` define o tipo inicial; `?accountId=<id>` pré-seleciona a conta (ignora ids inexistentes; usado por "Depositar" e "Transferir" do detalhe da conta); `?scan=true` mostra o botão "Tirar foto do cupom" (**não abre a câmera sozinho**: a leitura só começa por gesto do usuário).

## Objetivo

Lançar despesa, receita ou transferência, com parcelamento ou repetição e leitura de cupom por IA. No modo edição, alterar ou excluir uma transação existente.

## Elementos (ordem)

1. **Cabeçalho**: "Voltar", título ("Nova transação" / "Editar transação"), botão "Ler cupom com a câmera" (só na criação; vira "Lendo o cupom" desabilitado enquanto analisa; `<input type=file accept=image/* capture=environment>` com `aria-label` "Foto do cupom").
2. **Tipo** (`SegmentedControl`): Despesa / Receita / Transferência. Com cartão escolhido, Receita e Transferência ficam desabilitadas. Na edição, não é possível trocar transferência por outro tipo e vice-versa. Trocar de tipo limpa a categoria se ela não valer para o novo tipo e limpa os erros.
3. **Valor** (`id tx-amount`, `type=number`, `autoFocus` na criação; rótulo "Valor total" no parcelado). Com parcelado mostra "Nx de R$ ...".
4. **Descrição** (opcional; vazio vira "Despesa", "Receita" ou "Transferência").
5. **Categoria** (`CategorySelector` com as categorias do tipo + "Nova"; oculto em transferência). Obrigatória (também na edição; mantém a original se o tipo não mudou, inclusive categorias de sistema como fatura/pagamento).
6. **Conta ou cartão** (`Select` agrupado "Contas" / "Cartões de crédito"; em transferência vira "Conta de origem" e só lista contas) e **Conta de destino** (só em transferência; lista as contas diferentes da origem; padrão: a 1ª diferente) ou **Data** (`type=date`, padrão o dia local de hoje; em transferência a data vem abaixo).
7. Aviso "Você ainda não tem nenhuma conta." + botão "Criar conta" (`/new-account`) quando não há contas. Aviso "Compra no cartão não mexe no saldo da conta. O dinheiro sai quando você paga a fatura." quando o cartão está escolhido.
8. **Status**: Switch "Já paguei" / "Já recebi" ↔ "Pendente" (só para conta e não transferência; padrão efetivado). Transferência e compra no cartão são sempre efetivadas.
9. **Repetir** (só na criação; Switch): segmentos **Parcelado** (stepper "N parcelas", 2 a 60; o valor informado é o **total**, dividido em centavos exatos com o resto na 1ª parcela; descrição "X (i/N)"; parcelas mensais; futuras ficam pendentes) ou **Fixo** (frequência Diário, Semanal, Mensal, Anual; repete o mesmo valor; cria lançamentos para os próximos 30 dias, 26 semanas, 12 meses ou 3 anos).
10. Na edição de item de série: "Parcela i de N." ou "Faz parte de uma série fixa." + "A edição altera só este lançamento."
11. **Salvar** ("Salvar despesa/receita/transferência" ou "Salvar alterações") e, na edição, **Excluir transação**.

### Modal "Nova categoria"
Nome obrigatório; cria com o tipo atual (transferência vira despesa), ícone `category` e cor cinza. Não seleciona a categoria criada.

### Modal "Excluir transação?"
Texto "<descrição> será excluída e o saldo será ajustado." (+ "As faturas pagas por este pagamento voltam a ficar em aberto." se for pagamento de fatura). Em série (mais de 1 lançamento com o mesmo `parentTransactionId`): escolha **Só esta** ou **Toda a série (N lançamentos)**. Cancelar / Excluir.

## Estados

| Estado | Comportamento |
|---|---|
| Edição de id inexistente | Tela "Transação não encontrada" ("Ela pode ter sido excluída.") com botão "Ir para o extrato". |
| Validação | Erros por campo com ícone + texto (`aria-invalid`/`aria-describedby`): valor > 0; conta (ou cartão); origem e destino diferentes; categoria; data real. |
| Leitura de cupom | "Lendo o cupom…" (`role=status`); falha: "Não foi possível ler a nota. Digite os dados manualmente." (`role=alert`). Sem chave OpenRouter também cai nessa mensagem. |

## Regras de negócio

- Salvar na criação: `addTransaction` (ou `addTransfer`) e navega para `/`. Na edição: `updateTransaction` (reverte o efeito antigo no saldo e aplica o novo) e `navigate(-1)`.
- Compra no cartão: grava `creditCardId` e `accountId` = conta vinculada ao cartão; **nunca** muda saldo; entra como efetivada.
- Datas gravadas com `localDateToStorageISO` (sem erro de fuso).
- Pontos: +10 por operação de criação (uma série conta uma vez).
- Excluir: `deleteTransaction(id, 'ONE' | 'SERIES')` reverte saldo, devolve aporte à meta e reabre faturas se for pagamento.
- Editar pagamento de fatura para "pendente" reabre as faturas baixadas (estorno); efetivar de novo baixa de novo.
- O formulário de edição é preenchido uma única vez por `id` (mudanças em `transactions` não o resetam).

## Dados

Lê `categories`, `accounts`, `creditCards`, `transactions`. Escreve via `addTransaction`, `addTransfer`, `updateTransaction`, `deleteTransaction`, `addCategory`. Externo: `analyzeReceiptImage` (Gemini; exige `VITE_OPENROUTER_API_KEY`).

## Permissões

O botão FAB, o do header e os Quick Actions somem sem `canManageTransactions`, mas a rota **não** é bloqueada.

## Cobertura e2e

`transaction-form.spec.ts`: carrega, alternar tipo, labels, validação, sem conta, criar despesa/receita, persistência, editar (recalcula saldo), excluir (confirmação, saldo), data padrão local, dia X no extrato, categoria rápida e regressões (parcelado, fixo, transferência, compra no cartão). `accounts.spec.ts`: Depositar e Transferir pré-selecionam a conta.

## Problemas conhecidos

- Leitura de cupom depende de chave OpenRouter no cliente (README, R1); caminho de sucesso e erros cobertos em `e2e/llm.spec.ts`.
- `mimeType` vem do arquivo (`file.type`), padrão `image/jpeg`.
- Em edição de pagamento de fatura já efetivado, mudar o valor não rebaixa nem reabre faturas (README, N10).
