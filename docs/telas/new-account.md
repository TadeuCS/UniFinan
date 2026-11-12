# `/new-account` e `/edit-account/:id` — Conta bancária

Arquivo: `src/pages/accounts/ui/AccountForm.tsx` · Acesso: privada · Sem header nem nav inferior.

## Objetivo

- Criar: cadastrar uma conta (corrente, poupança, investimentos, dinheiro) com banco e saldo inicial.
- Editar/detalhe: ver o saldo e o extrato da conta, editar ou excluir.

## Elementos

### Cabeçalho
← Voltar (sempre `navigate('/')`), título "Nova Conta" ou o nome da conta. Em edição, botão lápis/X que mostra ou oculta o formulário (`showEditForm`, oculto por padrão em edição).

### Formulário (criação; ou edição com o formulário aberto)

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Tipo de Conta | 4 cartões 2×2: Conta Corrente (Dia a dia), Poupança (Reservas), Investimentos (Longo prazo), Dinheiro (Carteira) | padrão Corrente | Ao escolher Dinheiro, o banco é limpo. |
| Selecione o Banco | grade 3 colunas: Nubank, Itaú, Santander, Caixa, Mercado Pago, Inter, C6 Bank, Bradesco, Outro | não | Oculto para Dinheiro. Na criação, preenche o nome se estiver vazio ou com nome de banco. |
| Nome Personalizado | texto | sim | Placeholder "Ex: Nubank Salário, Itaú Poupança...". |
| Saldo Atual | `number` step 0,01 | sim | Em edição, **sobrescreve** o saldo (ajuste manual). |

Botões: "Cadastrar Conta" ou "Salvar Alterações"; em edição também **"Excluir Conta"** (ghost vermelho), com `window.confirm` avisando que as transações vinculadas serão apagadas.

### Detalhe (só edição)
- Card escuro "Saldo Disponível R$ x" com botões **"Depositar"** e **"Transferir"**, **sem `onClick`** (`:307-312`).
- "Extrato" + busca "Buscar nesta conta..." (descrição ou valor).
- Lista agrupada por dia (Hoje, Ontem ou "d de mês"). Cabeçalho do grupo fixo com `sticky top-16`.
- Cada item: ícone colorido, descrição, hora, selo "Agendado" (pendente), valor com sinal e rótulo:
  - Crédito: receita;
  - Débito: despesa;
  - Transferência: sem sinal;
  - Estorno/Cancelamento: descrição com "estorno", "reembolso" ou "cancelamento"; recebe sinal `+` e texto riscado.
- Vazio: "Nenhuma movimentação nesta conta." ou "Nenhuma transação encontrada para a busca.".

## Estados

| Estado | Comportamento |
|---|---|
| id inexistente | Redireciona para `/` (`:30-32`). |
| Vazio | Mensagens acima. |
| Carregando/erro | Não tratados. |

## Regras de negócio

- `addAccount`/`updateAccount`/`removeAccount` (`AppProvider.tsx:545-569`).
- Excluir remove a conta **e todas as transações com esse `accountId`** do estado local, inclusive compras no cartão vinculado. No Supabase só apaga a conta (as transações ficam órfãs, a confirmar conforme a FK).
- Cartões vinculados à conta excluída continuam apontando para ela.

## Dados

Lê `accounts`, `transactions`. Escreve `accounts`, `transactions`. Serviço: `databaseService.createAccount/updateAccount/deleteAccount`.

## Problemas de usabilidade e bugs suspeitos

1. **Nenhum link leva a `/new-account`:** `/accounts` aponta para `/add-account` (`ManagementViews.tsx:275`). Criar conta só é possível digitando a URL. **Alta**.
2. Botões "Depositar" e "Transferir" sem ação (`:307-312`). **Média**.
3. Em edição, o formulário fica oculto atrás de um ícone de lápis sem rótulo.
4. Editar o saldo sobrescreve o valor sem gerar transação de ajuste (o histórico deixa de bater).
5. Estornos recebem `+` e texto riscado só por palavra-chave na descrição; o tipo real é ignorado (`:125-137`).
6. O extrato da conta inclui as compras no cartão vinculado (mesmo `accountId`), exibidas como "Débito".
7. Hora exibida (`toLocaleTimeString`) é 21:00 em UTC-3 para lançamentos feitos pelo formulário (data = meia-noite UTC), e o agrupamento usa a data UTC (`:111`) enquanto o rótulo usa a hora local (a confirmar).
8. Voltar sempre vai para `/`, mesmo vindo de `/accounts`.
9. Modo real: a conta é gravada com `user_id='u1'` (`databaseService.ts:133`) e some ao recarregar. **Alta**.
