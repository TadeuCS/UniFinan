# `/new-transaction` e `/edit-transaction/:id` — Formulário de transação

Arquivo: `src/pages/transactions/ui/TransactionForm.tsx` · Acesso: privada. Sem header nem nav inferior; tela cheia com cabeçalho colorido próprio.

Parâmetros de URL: `?type=EXPENSE|INCOME|TRANSFER` define o tipo inicial; `?scan=true` tenta abrir o seletor de câmera/arquivo na montagem (`:55-61`).

## Objetivo

Lançar uma despesa, receita ou transferência, com opção de parcelamento ou recorrência e preenchimento por foto de cupom (IA). No modo edição, alterar uma transação existente.

## Elementos (ordem)

### Cabeçalho colorido (vermelho = despesa, verde = receita, azul = transferência)
- ← Voltar (`navigate(-1)`).
- **Segmented control**: Despesa / Receita / Transf. "Transf." fica desabilitado quando o meio de pagamento é cartão.
- Botão **scan** (`qr_code_scanner`; vira ampulheta enquanto analisa) → `<input type=file accept=image/* capture=environment>` oculto.
- "Valor da Transação": `R$` + input `type="number"` grande, com `autoFocus` e placeholder "0,00". **É o único campo obrigatório** (`:117`), verificado só como string não vazia.

### Card principal
| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Descrição | texto | não | Placeholder muda por tipo. Vazio vira "Receita" ou "Despesa". |
| Categoria | `CategorySelector` (grade de chips) + "Nova" | não | Lista só categorias do tipo atual. Oculto em transferência. "Nova" abre o modal *Nova Categoria*. |
| Data | `date` | não (padrão hoje) | Salva como `new Date(data).toISOString()` (meia-noite UTC). |
| Conta / Cartão | `select` com grupos "Contas" e "Cartões de Crédito" (prefixo 💳) | não | Oculto em transferência. Escolher um cartão força o tipo Despesa. |
| Status | linha clicável + Switch: "Efetivado" ou "Pendente (Agendado)" | — | Só para conta (não cartão) e não transferência. Padrão: Efetivado. |

### "Mais Opções (Repetição, Parcelamento)" (recolhível)
- Switch "Repetir Lançamento?".
- Abas **Parcelado (x Vezes)** / **Fixo (Assinatura)**.
- Parcelado: stepper − N Parcelas + (mínimo 2, máximo 60).
- Fixo: frequência Diário / Semanal / Mensal / Anual.

### Botão de envio
"Confirmar Despesa" ou "Confirmar Receita" (para transferência também diz "Despesa", `:367`). Ao salvar, navega para `/`.

### Modal "Nova Categoria"
Campo de nome e botão "Criar". Cria a categoria com o tipo atual, ícone `category` e cor cinza (`:382-388`). Não seleciona a categoria criada.

## Estados

| Estado | Comportamento |
|---|---|
| Analisando cupom | Ícone de ampulheta; nenhum overlay e nenhum bloqueio dos campos. |
| Erro de leitura | `alert('Não foi possível ler a nota.')`. |
| Edição de id inexistente | Formulário vazio. Salvar não faz nada (`find` falha), mas mesmo assim navega para `/`. |
| Sem contas | O select fica vazio e a transação é salva com `accountId: ''`. |

## Regras de negócio (via `AppProvider`)

- `addTransaction` (`AppProvider.tsx:504-530`):
  - gera o id e `userId`; status = `initialStatus` ou `COMPLETED`;
  - se `COMPLETED` e não é cartão, ajusta o `balance` da conta (+ receita, − qualquer outro tipo);
  - soma **+10 pontos** de gamificação;
  - modo real: grava no Supabase e atualiza o saldo da conta.
- Cartão: `accountId` = `linkedAccountId` do cartão; `creditCardId` preenchido; sempre `COMPLETED` (o switch não aparece, e o estado `isCompleted` fica como estava).
- **Transferência** (`addTransfer`, `AppProvider.tsx:537`): cria **uma** transação `TRANSFER` que debita a conta de origem. A conta de destino (`toAccountId`) é ignorada e nunca creditada.
- **Parcelamento/recorrência**: o objeto `recurrence` é montado (`:139-143`), mas `addTransaction` **ignora** `options.recurrence`. Nenhuma parcela futura é gerada; só um lançamento com o valor total.
- Edição (`updateTransaction`): substitui a transação e grava no Supabase. **Não recalcula** o saldo da conta (mudar valor ou status deixa o saldo inconsistente).
- Scan: `analyzeReceiptImage` (Gemini `gemini-2.5-flash`, `geminiService.ts:35-65`) devolve `amount`, `date`, `description` e `categoryGuess`. A categoria é escolhida por `includes` no nome.

## Dados

Lê `categories`, `accounts`, `creditCards`, `transactions`. Escreve `transactions`, `accounts.balance`, `categories`, `gamification.totalPoints`. Serviços: `databaseService.createTransaction/updateTransaction/updateAccount/createCategory`, `geminiService.analyzeReceiptImage`.

## Problemas de usabilidade e bugs suspeitos

1. **Transferência sem campo de destino:** com tipo Transf., o select Conta/Cartão some (`:250`) e não existe select de conta destino. `toAccountId` fica com a 2ª conta, sem o usuário ver, e mesmo assim é ignorado (`AppProvider.tsx:537`). **Alta**.
2. **Parcelamento e recorrência não geram lançamentos** (`AppProvider.tsx:504-530` ignora `options.recurrence`). A UI promete "x Vezes". **Alta**.
3. Editar não ajusta o saldo da conta; não há botão de excluir. **Média**.
4. `?scan=true` chama `fileInputRef.current?.click()` num `useEffect`, sem gesto do usuário (`:61`). Navegadores costumam bloquear isso (a confirmar). O efeito também roda a cada mudança em `transactions`.
5. O efeito de edição depende de `transactions` (`:84`). Qualquer alteração na lista (p.ex. fatura automática) recarrega o formulário e apaga o que o usuário digitou.
6. Data `AAAA-MM-DD` convertida para meia-noite UTC (`:120`). Em UTC-3, a lista mostra o dia anterior (a confirmar).
7. Sem validação: valor 0 ou negativo, categoria vazia e conta vazia são aceitos (`:117`).
8. Rótulo do botão "Confirmar Despesa" em transferências (`:367`).
9. O scan envia sempre `mimeType: 'image/jpeg'` (`geminiService.ts:52`); PNG/HEIC podem falhar.
10. Gemini lê `VITE_API_KEY` (`geminiService.ts:4`), mas o `.env.example` documenta `VITE_GEMINI_API_KEY`. Com a configuração documentada, o scan sempre falha. **Alta**.
11. A categoria nova criada no modal não é selecionada; o modal não tem escolha de ícone e cor.
12. A rota não respeita `canManageTransactions` (só o FAB some).
