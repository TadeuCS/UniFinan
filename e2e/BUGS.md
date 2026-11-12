# Bugs encontrados pela suíte e2e

Gerado contra `origin/main` após os PRs #1 a #4. Cada bug está marcado no spec com `test.fixme(true, 'BUG-NN: ...')`.
A coluna **Backlog** cruza com os ids `B#` de `docs/telas/README.md`. "novo" = não estava no backlog.
Arquivo:linha são prováveis (confirmar antes de corrigir).

| Id | Backlog | Tela | Passos | Esperado | Obtido | Arquivo:linha provável | Sev. | Impacto ao usuário |
|---|---|---|---|---|---|---|---|---|
| BUG-02 | B2, B3 | `/accounts`, `/cards` | Abrir a lista e clicar em "+ Nova Conta", "+ Novo Cartão" ou em um cartão | Abre o formulário (`/new-account`, `/new-credit-card`, `/edit-credit-card/:id`) | Vai para `#/add-account`, `#/add-card`, `#/edit-card/:id`; a tela fica em branco | `src/pages/settings/ui/ManagementViews.tsx:275,302,305` | alta | Não dá para criar conta/cartão nem editar cartão a partir das listas |
| BUG-03 | novo | qualquer rota inexistente | Abrir `#/rota-que-nao-existe` | Redireciona ou mostra "não encontrado" | Página totalmente vazia (sem rota catch-all) | `src/app/App.tsx` (Routes) | baixa | Link quebrado deixa o usuário sem saída |
| BUG-04 | novo | formulários de transação, conta, cartão, filtros | Procurar o campo pelo rótulo (`getByLabel('Descrição')`) | `<label>` associado ao `<input>` | `<label>` sem `htmlFor` e sem `id` no input | `TransactionForm.tsx:213-254`, `AccountForm.tsx:251-266`, `CreditCardForm.tsx:223-273` | média | Leitor de tela não anuncia o campo; toque no rótulo não foca o input |
| BUG-05 | B12 | `/edit-transaction/:id` | Abrir uma transação e procurar "Excluir" | Ação de excluir com confirmação | Não existe excluir transação em nenhuma tela | `TransactionForm.tsx` (sem ação); `AppProvider.tsx` | média | Lançamento errado não pode ser removido |
| BUG-06 | B25 | `/new-transaction` | Abrir o formulário depois das 21h (UTC-3) | Data padrão = hoje (local) | Data de amanhã (`toISOString()` em UTC) | `TransactionForm.tsx:26` (e `Goals.tsx:33`) | média | Lançamento noturno cai no dia seguinte |
| BUG-07 | B25 | `/new-transaction`, `/transactions` | Lançar despesa com data 15/03/2026 e abrir o extrato | Extrato mostra 15/03/2026 | Mostra 14/03/2026 (salvo como 00:00 UTC) e a conta mostra "21:00" | `TransactionForm.tsx:120`; `TransactionsList.tsx:~170` | média | Datas erradas no extrato, relatórios e fechamento de fatura |
| BUG-08 | novo | `/new-transaction` | Sem nenhuma conta cadastrada, digitar valor e confirmar | Aviso "cadastre uma conta" ou bloqueio | Volta para a home sem avisar; a transação some | `TransactionForm.tsx:109-139` | média | Primeiro uso: usuário acha que lançou e perdeu o dado |
| BUG-10 | novo | `/transactions` | Navegar o extrato por teclado / leitor de tela | Linhas são links ou botões focáveis | `<div onClick>` sem role nem tabindex | `TransactionsList.tsx:~150` | média | Inacessível por teclado e leitor de tela |
| BUG-11 | novo | `/accounts` | Abrir sem contas | Estado vazio com chamada para criar | Lista vazia sem texto | `ManagementViews.tsx:271-294` | baixa | Usuário novo vê tela vazia |
| BUG-12 | B26 | todas as rotas privadas | Recarregar (F5) ou abrir link direto em `#/transactions` | Mantém a rota | Vai para `#/login` e depois `#/` | `src/app/App.tsx:27-33` (`ProtectedRoute` ignora `isAuthLoading`) | alta | Perde a tela ao recarregar; deep link e PWA não funcionam |
| BUG-13 | B16 | header, dashboard, extrato | Clicar em "Ocultar saldo" | Valores mascarados | Só o ícone muda; nada é mascarado | `BaseLayout.tsx:56`; nenhuma tela lê `settings.isBalanceHidden` | média | Falsa sensação de privacidade |
| BUG-14 | novo | `/new-credit-card` | Sem contas, preencher nome e limite e cadastrar | Mensagem que pede para cadastrar uma conta | `alert("Por favor, preencha todos os campos obrigatórios.")` | `CreditCardForm.tsx:79-82` | baixa | Mensagem enganosa; usuário não sabe o que falta |
| BUG-15 | B20 | `/categories` | Abrir uma categoria e procurar "Excluir" | Excluir categoria | Não existe | `ManagementViews.tsx:321-382` | baixa | Categoria criada por engano fica para sempre |
| BUG-16 | B20 | `/categories` | Nova categoria | Escolher tipo, ícone e cor | Modal só tem "Nome"; toda nova é despesa | `ManagementViews.tsx:375-380` | média | Não dá para criar categoria de receita |
| BUG-17 | novo | `/budgets` | Ler o nome dos botões de editar | `aria-label="Editar orçamento de X"` | Botão só com ícone (nome vem do texto do ícone, "edit") | `ManagementViews.tsx:~405` | baixa | Leitor de tela anuncia "edit" |
| BUG-18 | B19 | `/reports` | Abrir o seletor de ano | Inclui o ano atual, selecionado | Só 2023 a 2025 | `ManagementViews.tsx:507` | média | Relatório do ano corrente inacessível |
| BUG-19 | novo | `/settings` | Ler o nome dos switches | Cada switch com nome (Tema, Saldos, ...) | `role="switch"` sem `aria-label`/`aria-labelledby` | `src/shared/ui/Switch.tsx` | média | Leitor de tela anuncia "switch" sem contexto |
| BUG-22 | novo | header | Ler o nome do link do sino | "Notificações" | Link só com ícone, sem `aria-label` | `BaseLayout.tsx:60-65` | baixa | Idem |
| BUG-23 | B9 | `/import-invoice` | Processar PDF, confirmar um item | Lançamento na conta do usuário, saldo muda | `accountId: 'a1'` fixo; saldo não muda | `InvoiceImport.tsx:40` | alta | Importação não afeta nenhuma conta real |
| BUG-24 | novo | drawer mobile | Abrir o menu e apertar Esc | Fecha | Continua aberto | `src/shared/ui/Sidebar.tsx` | baixa | Teclado/acessibilidade |
| BUG-25 | novo | todo o modo demo (dev server) | Criar conta, recarregar a página | Conta continua lá | Estado volta ao inicial: o efeito de persistência grava `INITIAL_STATE` por cima antes da 2ª leitura do `React.StrictMode` | `AppProvider.tsx:~211` (persistência sem guarda de hidratação) + `main.tsx` | média (só dev) | Em dev os dados do demo somem a cada reload; em produção passa (rodar `E2E_BUILD=1`) |
| BUG-26 | novo | nav inferior (mobile) | Ler o nome do botão "+" | "Novo lançamento" | Link só com ícone | `BaseLayout.tsx:~93` | baixa | Ação principal sem nome para leitor de tela |

## Bugs do backlog já corrigidos no main (testes ativos, passam)

| Backlog | O que | Como a suíte cobre |
|---|---|---|
| B1 | `/goals` quebrava sem metas (EmptyState sem import) | `goals.spec.ts` (estado vazio e criação da primeira meta) |
| B11 | Logout no demo apagava os dados | `auth.spec.ts` "sair da conta nao apaga os dados" |
| B17 | Tema: dois estados concorrentes | `dashboard.spec.ts`, `management.spec.ts` (tema e `.dark`) |

## Limitações de cobertura

- Login real (Supabase, Google, magic link, convite) não é testado: exige backend e chaves. Só o fluxo demo após "Sair da Conta".
- Itens do backlog sem teste: B4/B5 (recorrência, transferência), B10 (cartão contado 2-3x), B13/B14, B28 (aporte em meta).
- Persistência após reload só valida no build de produção: `E2E_BUILD=1 npx playwright test` (BUG-25).
- Fonte Material Symbols e fontes externas são bloqueadas e substituídas por CSS local (testes herméticos).
