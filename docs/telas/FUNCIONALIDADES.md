# Funcionalidades de ponta a ponta

Estado no `main` `c28c08f`. Status: **ok** = funciona; **parcial** = funciona com lacunas (descritas); **depende de chave** = precisa de `VITE_OPENROUTER_API_KEY` no cliente (risco R1, ver [README.md](README.md)); **inexistente** = só há estado ou código sem UI. "Modo real" = Supabase; "demo" = `localStorage`. A coluna e2e cita o spec em `e2e/` (todos rodam em modo demo).

| # | Funcionalidade | Telas | Status | Resumo e e2e |
|---|---|---|---|---|
| 1 | Login Google (OAuth) | `/login` | ok (real) / desabilitado no demo | `signInWithOAuth`; no demo o botão fica desabilitado. Sem e2e. |
| 2 | Login por link mágico (e-mail) | `/login` | ok (real) | `signInWithOtp`; feedback por `alert`. Sem e2e. |
| 3 | Perfis locais (demo) | `/login` | ok | `localStorage['finance_saved_profiles']`; escolher, adicionar e remover perfil. `auth.spec.ts`. |
| 4 | Logout | Sidebar, `/settings` | ok | Pede confirmação. Demo: só zera o usuário, **dados permanecem**. Real: `signOut` e limpa a memória. `auth.spec.ts`. |
| 5 | Despesa ou receita simples | `/new-transaction` | ok | Valor > 0, conta e categoria obrigatórios; atualiza saldo se efetivada; +10 pontos. `transaction-form.spec.ts`. |
| 6 | Lançamento pendente | `/new-transaction`, `/edit-transaction/:id` | ok | Switch "Já paguei/Já recebi" ↔ "Pendente"; efetivar editando o status ajusta o saldo (`toggleTransactionStatus`/`updateTransaction`). |
| 7 | **Parcelado** | `/new-transaction` > Repetir > Parcelado | ok | 2 a 60 parcelas; valor informado = total, dividido em centavos exatos (resto na 1ª); "X (i/N)"; mensal; futuras `PENDING`. `transaction-form.spec.ts`. |
| 8 | **Fixo** (recorrente) | `/new-transaction` > Repetir > Fixo | ok | Diário, Semanal, Mensal ou Anual; horizonte fixo de 30 dias, 26 semanas, 12 meses ou 3 anos (não há geração contínua). `transaction-form.spec.ts`. |
| 9 | **Transferência entre contas** | `/new-transaction` (Transferência), detalhe da conta (Transferir) | ok | Origem e destino obrigatórios e diferentes; debita a origem e credita o destino; aparece como "Origem → Destino"; não é despesa. `transaction-form.spec.ts`, `accounts.spec.ts`. |
| 10 | Compra no cartão | `/new-transaction` (select Conta/Cartão) | ok | `creditCardId`; nunca altera saldo; entra na fatura aberta; despesa no dia da compra. `transaction-form.spec.ts`, `credit-cards.spec.ts`. |
| 11 | Editar transação | `/transactions` → `/edit-transaction/:id`; modal em `/edit-credit-card/:id` | ok | Reverte o efeito antigo e aplica o novo no saldo; formulário preenchido uma vez por id. `transaction-form.spec.ts`. |
| 12 | **Excluir transação, com escolha de série** | `/edit-transaction/:id` | ok | Confirmação; em parcelado/fixo escolhe "Só esta" ou "Toda a série (N)"; reverte saldo, meta e reabre faturas de pagamento. `transaction-form.spec.ts` (excluir; a escolha de série sem teste dedicado). No modo real, a série perde o agrupamento ao recarregar (migração SQL pendente, R2). |
| 13 | **Scan de cupom com IA** | `/new-transaction` (botão do cabeçalho; `?scan=true`) | depende de chave | IA preenche valor, data, descrição e categoria; só por gesto do usuário; falha → "Não foi possível ler a nota...". Sem e2e do caminho de sucesso. |
| 14 | **Importar fatura por PDF** | `/import-invoice` | depende de chave | Escolhe o cartão e o PDF (até 10 MB), IA extrai os itens, revisão com seleção/edição e aviso "Já lançado", importa como compras no cartão. Sem chave: erro claro, nada é criado. `invoice-import.spec.ts` (sem chave). Pendências: README, N6. |
| 15 | Extrato com busca e filtros | `/transactions` | ok | Busca, chips de tipo, período (mês, "Ver tudo", De/Até), status, categoria, conta, faixa de valor; totais do período. `transactions.spec.ts`. |
| 16 | Dashboard mensal | `/` | ok | Saldo previsto ou realizado, "Disponível hoje", entradas, saídas, resultado; sem dupla contagem de cartão; transferência não é despesa. `dashboard.spec.ts`. |
| 17 | Navegar por meses | `/`, `/transactions`, `/budgets` | parcial | `DateNavigator` pula mês em dias 29 a 31 (R6). Quick Actions só no mês corrente. |
| 18 | **Organizar o início** | `/` (botão "Organizar início"); `/settings` | ok | Mostrar/ocultar, reordenar com setas e "Restaurar padrão" em Início; Configurações só reordena. `dashboard.spec.ts`, `management.spec.ts`. |
| 19 | Cadastrar conta | `/new-account` | ok | Tipo, banco, nome, saldo inicial. `accounts.spec.ts`. |
| 20 | Detalhe e extrato da conta | `/edit-account/:id` | ok | Saldo, Depositar, Transferir, Editar, extrato por dia com busca. `accounts.spec.ts`. |
| 21 | Ajustar saldo e excluir conta | `/edit-account/:id` | ok | Alterar saldo cria "Ajuste de saldo" (`adj`, conta no fluxo, sem pontos). Excluir apaga os lançamentos, devolve aportes e reabre faturas; bloqueada se paga fatura de cartão. `accounts.spec.ts`. |
| 22 | Cadastrar e editar cartão | `/new-credit-card`, `/edit-credit-card/:id` | ok | Apelido, cor, limite, fechamento, vencimento, conta pagadora. **Sem exclusão de cartão** (R4). `credit-cards.spec.ts`. |
| 23 | Fatura aberta e histórico | widget Cartões, `/cards`, `/edit-credit-card/:id` | ok | `currentInvoice` derivado (compras do ciclo, com limite superior de data); histórico de 12 meses. `credit-cards.spec.ts`. |
| 24 | Fechamento automático de fatura | global (`computeInvoiceBills`) | ok | Cria "Fatura <cartão>" `PENDING` (memo, não mexe no saldo) no vencimento do ciclo fechado; não duplica. Só verificação unitária. |
| 25 | **Pagamento parcial de fatura e estorno** | `/edit-credit-card/:id` (modal "Pagar fatura"); `/edit-transaction/:id` | ok | Baixa só faturas do mesmo cartão, da mais antiga para a mais nova; parcial reduz o valor e mantém pendente; excluir o pagamento ou torná-lo "pendente" reabre as faturas. Sem e2e (unitário). Pendências: editar valor de pagamento efetivado não rebaixa; pagamentos antigos sem `settledBills` não reabrem (R9). |
| 26 | Categorias (criar, editar, excluir) | `/categories`; modal "Nova" no formulário de transação | ok | Tipo, ícone e cor; excluir só sem lançamentos; padrão do modo real não excluível. `management.spec.ts`. |
| 27 | Orçamentos por categoria | `/budgets`, widget Orçamentos | ok | Limite mensal editável (persiste); consumo com barra e alertas (≥ 90%, estourado). `management.spec.ts`. |
| 28 | **Metas** (criar, editar, excluir) | `/goals` | ok | Admin cria, edita e exclui; simulação "N meses"; membro só vê e guarda. `goals.spec.ts` (criar e aporte; editar/excluir sem teste dedicado). |
| 29 | **Aporte em meta** | `/goals` (modal "Guardar dinheiro") | ok | Transferência da origem para o destino, soma na meta, não é despesa; excluir o aporte devolve à meta. `goals.spec.ts`. |
| 30 | **Conquistas derivadas** | `/gamification`, sidebar, widget | ok | Pontos (+10 por operação, 0 em ajuste de saldo), nível (1000 pontos), sequência e 3 conquistas calculados dos dados. `gamification.spec.ts`. |
| 31 | Recompensa sugerida por IA | `/gamification` | depende de chave | IA (OpenRouter); erro vira mensagem, sem persistir o texto de erro. `gamification.spec.ts` (sem chave). |
| 32 | Relatórios | `/reports` | ok | Mês ou ano, anos dinâmicos, fluxo e despesas por categoria. `management.spec.ts`. |
| 33 | **Convite de membros** | `/members` → `/login?invite=` | parcial | Gera link (5 min) e código de 6 dígitos, copiar, WhatsApp; aceite com e-mail e (se expirado) código. **Só no `localStorage` do navegador do admin**; sem persistência no modo real (R3). `management.spec.ts`, `auth.spec.ts`. |
| 34 | Permissões por membro | `/members`, nav, atalhos | parcial | `canManageTransactions` só esconde atalhos; `canViewReports` sem efeito; sem UI de edição (R10). |
| 35 | Convidar amigos (share) | Sidebar | ok | `navigator.share` ou cópia de `https://unifinan.app`. |
| 36 | Notificações in-app | `/notifications` | parcial | Lista, filtro e marcar como lida; **nada gera notificações** (só mock no demo). `notifications.spec.ts`. |
| 37 | Lembretes e push | `/settings` | inexistente | Só salva `notificationSchedule`; nenhum envio. |
| 38 | Open Finance | `/settings` | inexistente | Selo "Em breve"; `connectOpenFinance` sem chamador. |
| 39 | **Tema claro, escuro e sistema** | header (`ThemeToggle`), `/settings` | ok | Estado único `settings.theme`; "Sistema" acompanha o SO; `.dark` em `<html>`. `dashboard.spec.ts`, `management.spec.ts`. |
| 40 | **Ocultar valores** | header, `/accounts`, `/settings` | ok | Mascara todo valor monetário (`R$ •••••`) via `useMoney`. `dashboard.spec.ts`, `accounts.spec.ts`, `management.spec.ts`. |
| 41 | Idioma (pt-BR, en-US, es-ES) | `/settings` | parcial | Só `/settings` e título/filtros do extrato são traduzidos (R13). `management.spec.ts`. |
| 42 | Biometria e PIN | — | inexistente | Estado e funções no provider, sem UI. |
| 43 | Página não encontrada | `*` | ok | `NotFound` com "Voltar ao início". `navigation.spec.ts`. |
| 44 | Falha de carregamento de tela | global | ok | `lazyWithRetry` (retry + 1 reload), `ErrorBoundary` mantém o shell; risco de loop se `sessionStorage` falhar (R5). `navigation.spec.ts`. |
| 45 | Persistência real (Supabase) | todas | parcial | Transações, contas, cartões, metas e categorias gravam com o `user_id` da sessão. Não persistem: membros, convites, notificações, gamificação. Colunas `to_account_id`, `parent_transaction_id`, `invoice_card_id`, `settled_bills` não gravadas (R2). Sem e2e. |

## Regras transversais

- **Fatura e pagamento são memo/liquidação**: fora de receita, despesa, gráficos e orçamentos; a despesa é a compra.
- **Ajuste de saldo** conta no fluxo do mês, mas não dá pontos, sequência nem conquistas.
- **Patrimônio total em contas** (`/accounts`, todas as contas) × **Disponível hoje** (dashboard, só corrente e dinheiro).
- Datas locais sem erro de fuso (`@shared/lib/date`); todo valor monetário passa por `useMoney`.

## Segurança: segredos no bundle

Todo `VITE_*` é inlinado no JavaScript do navegador. Estado atual: `.env.example` e `src/shared/config/env.ts` só definem `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_OPENROUTER_API_KEY`, `VITE_IS_DEMO_MODE` e `VITE_SKIP_LOGIN`. Os serviços Belvo, OneSignal e OpenAI e as variáveis de Stripe e Upstash foram removidos do cliente no PR #3. **A chave do Gemini continua exposta** (README, R1): mover as chamadas para uma Edge Function e remover a variável do cliente; até lá, usar chave restrita por domínio e cota. Nenhum valor real de chave aparece neste repositório.
