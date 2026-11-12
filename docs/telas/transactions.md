# `/transactions` — Extrato completo

Arquivo: `src/pages/transactions/ui/TransactionsList.tsx` · Acesso: privada · Tem header e nav inferior.

## Objetivo

Listar todas as transações (de todas as contas e cartões), buscar, filtrar e abrir para edição.

## Elementos

1. **Título** "Extrato Completo" (i18n) + botão de filtro (ícone `filter_list`; mostra a contagem de filtros ativos, `:85-95`).
2. **Busca rápida**: texto; compara com a descrição (sem diferenciar maiúsculas) ou com o valor como string (`:37-44`).
3. **Resumo de filtros ativos**: só aparecem chips de "Data" (quando há data inicial) e de status, mais o link "Limpar" (`:110-117`).
4. **Lista**, ordenada por data decrescente. Cada item mostra:
   - barra colorida: verde = receita, índigo = cartão, vermelho = despesa, cinza = pendente;
   - descrição, data (`toLocaleDateString()` no locale do navegador), selo "Pendente" e selo "Crédito";
   - valor `+`/`-` R$. Transferência aparece com `-`.
   - Clicar abre `/edit-transaction/:id`.
5. **Modal "Filtros"** (`:164-227`):

| Campo | Tipo | Observação |
|---|---|---|
| De / Até | `date` | Comparação `new Date(t.date)` com `new Date(início/fim)`. |
| Descrição | texto | Filtro adicional à busca rápida. |
| Status | select: Todos / Conciliado / Pendente | |
| Categoria | select: Todas + todas as categorias | Não separa receita de despesa. |
| Conta | select: Todas + contas | Filtra por `accountId`. Compras no cartão aparecem na conta vinculada. Não há filtro por cartão. |
| Faixa de valor | 2 × `number` (Mín/Máx) | |

Botões: "Limpar" (zera e fecha) e "Aplicar" (só fecha; os filtros já valem em tempo real).

## Estados

| Estado | Comportamento |
|---|---|
| Carregando | `SkeletonTransactionList` com 5 itens quando `isTransactionsLoading`. |
| Vazio | Ícone `search_off` + "Nenhuma transação encontrada." (+ "Busca: ..." se houver busca). A mesma mensagem vale para "sem dados" e "sem resultado"; não há CTA para criar. |
| Erro | Não tratado. |

## Dados

Lê `transactions`, `categories`, `accounts`, `isTransactionsLoading`. Não escreve.

## Problemas de usabilidade e bugs suspeitos

1. Não há agrupamento por data nem total do período; a lista não tem paginação (renderiza tudo, com animação escalonada de 50 ms por item, `:133`).
2. Não há como excluir uma transação aqui (nem em nenhuma outra tela).
3. Os chips de filtro ativo ignoram categoria, conta, valor, descrição e "Até" (`:113-114`), mas a contagem os inclui.
4. Item clicável é uma `div` sem papel de botão nem foco por teclado (`:127-134`).
5. Categoria não aparece no item da lista.
6. Contraste baixo no escuro (4 ocorrências de `dark:text-slate-800`/`dark:placeholder:text-slate-800`, p.ex. `:155`, `:181`).
7. Rótulos parcialmente fixos ("De", "Até", "Todos", "Crédito", "Todas as Contas").
8. Datas exibidas podem aparecer 1 dia antes em UTC-3 (a confirmar).
