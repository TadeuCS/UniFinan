# `/new-credit-card` e `/edit-credit-card/:id` — Cartão de crédito

Arquivo: `src/pages/credit-cards/ui/CreditCardForm.tsx` · Acesso: privada · Sem header nem nav inferior; tem barra de ação fixa no rodapé.

> **Nenhum link do app chega a estas rotas.** O widget do dashboard e `/cards` apontam para `/add-card` e `/edit-card/:id`, que não existem.

## Objetivo

Cadastrar o cartão (limite, fechamento, vencimento, conta pagadora). No detalhe: ver a fatura aberta, o histórico de faturas e os lançamentos, editar lançamentos e pagar a fatura.

## Elementos (ordem)

1. ← Voltar (`/`) e título "Novo Cartão de Crédito" ou "Detalhes do Cartão".
2. **Prévia do cartão** (gradiente da cor escolhida):
   - nome (ou "Nome do Cartão"), "Fatura Aberta: R$ x", "Fechamento: dia N", "Vence: dia M";
   - em edição, botão de pagamento no canto (abre o modal Pagar Fatura).
3. **Formulário** (não é um `<form>`; os `required` não têm efeito):

| Campo | Tipo | Obrigatório (validado em `handleSubmit`) |
|---|---|---|
| Apelido do Cartão | texto | sim (`alert` se vazio) |
| Cor do Cartão | 8 bolinhas de gradiente (Roxo Nubank, Laranja Itaú, Vermelho Santander, Preto Black, Azul Caixa, Verde Elo, Dourado Gold, Rosa) | padrão roxo |
| Limite Total | `number` step 0,01 | sim |
| Dia Fechamento | select 1–31 | padrão 1 |
| Dia Vencimento | select 1–31 | padrão 10 |
| Vínculo de Pagamento | select de contas `CHECKING`/`SAVINGS` com saldo | sim |

4. **Detalhe (edição)**:
   - "Histórico de Faturas": barras dos últimos 12 meses; compra após o dia de fechamento vai para o mês seguinte. Vazio: "Sem histórico de faturas.";
   - "Lançamentos no Cartão": lista (descrição, data, valor, selo parcela `i/n` se existir). Clicar abre o modal **Editar Lançamento** (descrição, valor, data; Cancelar/Salvar). Vazio: "Nenhuma compra neste cartão.".
5. **Barra fixa no rodapé**:
   - criação: "Cadastrar Cartão";
   - edição: "Salvar" + "Pagar Fatura" (se há fatura pendente) ou "Lançar Pagamento".
6. **Modal "Pagar Fatura"**:
   - Conta de Pagamento (select `CHECKING`/`SAVINGS`);
   - Valor do Pagamento (`number`, pré-preenchido com a fatura pendente "Fatura <nome>" ou 0);
   - texto "Fatura Atual (Fechada): R$ <valor digitado>" (repete o campo);
   - Data do Pagamento;
   - botão "Confirmar Pagamento".

## Regras de negócio

- **Fatura aberta** (`getCardStats`, `AppProvider.tsx:334-353`): soma das despesas do cartão com data > último fechamento, **sem limite superior** (parcelas ou compras futuras entram).
- **Fechamento automático** (`AppProvider.tsx:253-330`): quando a data de fechamento passa, cria a despesa `PENDING` "Fatura <nome>" na data de vencimento, na conta vinculada (ou na 1ª conta), com a soma das despesas do ciclo. Só cria se ainda não existir uma com a mesma descrição e data.
- **Pagar** (`payCreditCardInvoice`, `:602-621`): cria a despesa `COMPLETED` "Pagamento Fatura" (debita a conta, +10 pontos) e marca como `COMPLETED` **toda** transação `PENDING` cuja descrição contém "Fatura" e cujo valor é igual ao pago.
- Editar lançamento: `updateTransaction` sem efeito no saldo.

## Dados

Lê `accounts`, `creditCards`, `transactions`. Escreve `creditCards`, `transactions`, `accounts.balance`. Serviços: `databaseService.createCard/updateCard/createTransaction/updateTransaction`.

## Problemas de usabilidade e bugs suspeitos

1. **Rotas inalcançáveis** por links (`DashboardWidgets.tsx:48,59`; `ManagementViews.tsx:302,305`). **Alta**.
2. **A barra fixa cobre a sidebar desktop:** `fixed bottom-0 left-0 right-0 z-50` (`:379`) fica sobre a sidebar `z-20`, escondendo o botão "Sair". No mobile, também sobrepõe o conteúdo final. **Média**.
3. Pagamento parcial não baixa a fatura; pagamento de valor igual pode baixar a fatura de **outro** cartão (o match é por `includes('Fatura')` + valor, `AppProvider.tsx:615`). **Média**.
4. Gastos do cartão contados em dobro ou triplo no dashboard (ver [dashboard.md](dashboard.md)).
5. `linkedAccountId` inicia em `accounts[0]`, mesmo que seja Dinheiro ou Investimento, que não aparecem no select (`:30`, `:294`). O valor salvo difere do exibido.
6. Sem excluir cartão; sem validar vencimento × fechamento; dia 31 em meses curtos vira dia 1–3 do mês seguinte (`dateUtils.ts:10-11`).
7. Modais com classes só claras (`bg-slate-50`, `text-slate-800` sem `dark:`, `:404-448`).
8. "Fatura Atual (Fechada)" só repete o valor digitado (`:422`).
9. Eixo Y do gráfico usa "K0" para valores abaixo de 1.000 (`:319`).
10. Modo real: o cartão é gravado com `user_id='u1'` (`databaseService.ts:161`).
