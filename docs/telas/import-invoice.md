# `/import-invoice` — Importar fatura (PDF)

Arquivo: `src/pages/transactions/ui/InvoiceImport.tsx` · Serviço: `src/shared/api/aiService.ts` (`extractInvoiceFromPdf`) · Acesso: privada · Sem header nem nav inferior.

## Objetivo

Ler o PDF da fatura de um cartão por IA, revisar os itens e lançá-los como compras no cartão.

## Pré-requisito

**`VITE_OPENROUTER_API_KEY` no cliente** (risco R1, ver README). Sem a chave, "Ler fatura" mostra "A leitura por IA não está configurada neste ambiente." e **nenhum lançamento é criado**.

## Elementos (ordem)

Cabeçalho: "Voltar" (no passo 2 volta ao passo 1; no passo 1, `navigate(-1)`), "Importar fatura" e "Passo 1 de 2" / "Passo 2 de 2".

### Sem cartão cadastrado
`EmptyState` "Nenhum cartão cadastrado" + botão "Cadastrar cartão" (`/new-credit-card`).

### Passo 1 (escolher)
- `Select` **Cartão da fatura** (padrão: o 1º cartão).
- Botão grande **Arquivo PDF** ("Escolher PDF da fatura", mostra nome e KB; "Baixe no app do banco. Até 10 MB."). Aceita só PDF (`application/pdf` ou extensão `.pdf`) até 10 MB; senão mostra "O arquivo precisa ser um PDF." ou "O PDF tem mais de 10 MB.".
- Aviso de privacidade: "O PDF é enviado a um serviço de IA para extrair os itens. Nada é salvo antes da sua revisão."
- Botão **Ler fatura** (desabilitado sem arquivo; vira "Lendo…" e depois "Tentar de novo" após erro).

### Passo 2 (revisar)
- Resumo "N itens encontrados · R$ x selecionados" e "Marcar todos / Desmarcar todos".
- Cada item: caixa de seleção (`role=checkbox`), descrição, selo **"Já lançado"** (duplicado), data, categoria ("(padrão)" quando a IA não sugeriu), valor e botão de edição que abre descrição, valor, data e categoria (só categorias de despesa).
- Botão **"Importar N itens"**; mensagem de erro se algum selecionado não tem descrição, valor > 0, data ou categoria.

## Estados

| Estado | Comportamento |
|---|---|
| Carregando | "Lendo a fatura… pode levar até 30 segundos." (`role=status`). |
| Erro | Alerta "Não conseguimos ler este PDF" com a causa (sem chave, limite de uso, chave inválida, conexão, resposta inesperada, "Nenhum lançamento encontrado no PDF.") e "Nenhum lançamento foi criado.". |
| Revisão | Itens editáveis; duplicados vêm desmarcados. |

## Regras de negócio

- Itens válidos da IA: descrição não vazia, valor > 0 e ≤ 1.000.000; datas só no formato `AAAA-MM-DD` real (senão ficam em branco e precisam ser preenchidas).
- Duplicado = mesmo cartão, mesmo dia, mesmo valor e **mesma descrição** (comparação exata, sem diferenciar maiúsculas).
- Importar chama `addTransaction` por item selecionado: `EXPENSE`, `creditCardId` = cartão, `accountId` = conta vinculada ao cartão, `COMPLETED`, data local sem erro de fuso. Compra no cartão **não mexe no saldo**. Depois navega para `/transactions`.
- Categoria padrão = 1ª categoria de despesa quando a IA não sugere uma que case por nome.

## Dados

Lê `categories`, `creditCards`, `transactions`. Escreve via `addTransaction`. Externo: OpenRouter (`VITE_LLM_MODEL`, padrão `google/gemini-2.5-flash`) com o PDF em base64.

## Cobertura e2e

`invoice-import.spec.ts`: sem cartão orienta a cadastrar; botão voltar; passo 1; processar **sem chave** mostra erro claro e não cria lançamentos. `credit-cards.spec.ts`: importar a partir de `/cards`. **O caminho de sucesso (IA) não é testado** (depende de integração externa).

## Problemas conhecidos

- Depende de chave no cliente (README, R1).
- "Já lançado" compara a descrição exata: parcela do PDF "LOJA 01/03" × app "LOJA (1/3)" duplica.
- Sem categoria de despesa cadastrada, todos os itens ficam inválidos.
- Arquivo e cartão não ficam travados durante a leitura (só o botão).
(README, N6.)
