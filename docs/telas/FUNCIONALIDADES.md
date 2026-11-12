# Funcionalidades de ponta a ponta

Status: **ok** = funciona; **parcial** = funciona com lacunas; **simulada** = UI existe mas o efeito é fixo ou falso; **quebrada** = falha; **inexistente** = só há código de serviço ou estado, sem UI.

"Persistência real" = gravação no Supabase no modo não-demo.

| # | Funcionalidade | Telas envolvidas | Status | Resumo / onde falha |
|---|---|---|---|---|
| 1 | Login Google (OAuth) | `/login` | ok (real) / simulada (demo) | `supabase.auth.signInWithOAuth`. No demo, o botão abre um fluxo que imita a tela do Google. |
| 2 | Login por Magic Link | `/login` | ok (real) | `signInWithOtp`; feedback por `alert`. |
| 3 | Perfis locais e troca de conta (demo) | `/login` | ok | `localStorage['finance_saved_profiles']`. |
| 4 | Logout | Sidebar, `/settings` | parcial | Sem confirmação; no demo apaga todos os dados (`AppProvider.tsx:411-414`). |
| 5 | Cadastrar despesa ou receita simples | `/new-transaction` (via FAB ou Quick Actions) | ok | Atualiza o saldo se efetivada; +10 pontos. Sem validação de valor, categoria ou conta. |
| 6 | Cadastrar despesa pendente (agendada/provisionada) | `/new-transaction`, `/` | ok | Switch "Pendente"; entra no "Saldo Projetado". Não há ação para efetivar depois: `toggleTransactionStatus` é vazio (`AppProvider.tsx:600`); só editando o status, e o saldo não é ajustado. |
| 7 | **Cadastrar despesa parcelada** | `/new-transaction` > Mais Opções > Parcelado | **quebrada** | A UI coleta 2–60 parcelas, mas `addTransaction` ignora `options.recurrence`. Grava um único lançamento com o valor total. |
| 8 | Despesa fixa / assinatura recorrente | `/new-transaction` > Fixo | **quebrada** | Mesmo motivo do item 7: nenhuma ocorrência futura é criada. |
| 9 | Transferência entre contas | `/new-transaction` (Transf.) | **quebrada** | Não há campo de destino; cria só o débito na origem (`AppProvider.tsx:537`). |
| 10 | Compra no cartão de crédito | `/new-transaction` (select Conta/Cartão) | parcial | Grava com `creditCardId`; não mexe no saldo. Conta em dobro no dashboard (compra + fatura). |
| 11 | Editar transação | `/transactions` → `/edit-transaction/:id`; `/edit-credit-card/:id` (modal) | parcial | Não recalcula saldo; o formulário pode ser resetado por mudanças em `transactions`. |
| 12 | Excluir transação | — | inexistente | Nenhuma tela nem ação no provider. |
| 13 | **Scan de cupom com IA** | Quick Action "Scan" → `/new-transaction?scan=true`; botão scan do formulário | parcial / quebrada pela configuração | Gemini `analyzeReceiptImage` preenche valor, data, descrição e categoria. A chave lida é `VITE_API_KEY`, mas o `.env.example` documenta `VITE_GEMINI_API_KEY`. `mimeType` fixo `image/jpeg`. A abertura automática por `?scan=true` provavelmente é bloqueada pelo navegador. |
| 14 | **Importar fatura PDF com IA** | Quick Action "Fatura PDF" ou `/settings` → `/import-invoice` | **simulada** | O PDF não é lido; envia um texto fixo à IA ou cai em 2 itens mock. Grava na conta `'a1'`, com data de hoje e sem cartão. |
| 15 | Extrato com busca e filtros | `/transactions` | ok | Busca, período, status, categoria, conta e faixa de valor. |
| 16 | Dashboard mensal (saldo atual/projetado, entradas/saídas, resultado) | `/` | parcial | Contagem dupla de cartão; transferências contadas como saída; saldo de meses passados ignora o saldo inicial. |
| 17 | Navegar por meses no dashboard | `/` | ok | Quick Actions só aparecem no mês atual. |
| 18 | Organizar cards do dashboard | `/` (botão `tune`), `/settings` | parcial | Só reordena (drag HTML5 ou setas). Não mostra nem oculta cards; o widget Gamificação fica fora do padrão. |
| 19 | Cadastrar conta | `/new-account` | parcial | Formulário ok, mas nenhum link chega à rota (`/add-account` quebrado). Modo real grava `user_id='u1'`. |
| 20 | Detalhe e extrato da conta | `/accounts` ou widget → `/edit-account/:id` | parcial | Extrato agrupado por dia; "Depositar" e "Transferir" sem ação. |
| 21 | Ajustar saldo / excluir conta | `/edit-account/:id` | parcial | O ajuste sobrescreve o saldo sem lançamento; a exclusão apaga as transações locais. |
| 22 | Cadastrar e editar cartão | `/new-credit-card`, `/edit-credit-card/:id` | **quebrada (inalcançável)** | Links apontam para `/add-card` e `/edit-card/:id`. |
| 23 | Fatura aberta e histórico de faturas | widget Cartões, `/edit-credit-card/:id` | parcial | `getCardStats` sem limite superior de data; `/cards` mostra `currentInvoice` (sempre 0). |
| 24 | Fechamento automático de fatura | global (`AppProvider.tsx:253-330`) | parcial | Cria a despesa pendente "Fatura <cartão>" no vencimento. Match frágil por descrição; usa a 1ª conta se não houver vínculo. |
| 25 | Pagar fatura | `/edit-credit-card/:id` (modal) | parcial | Debita a conta; baixa a fatura pendente de **mesmo valor** com "Fatura" na descrição, que pode ser de outro cartão. Pagamento parcial não baixa nada. |
| 26 | Categorias (criar/editar) | `/categories`; modal "Nova" no formulário de transação | parcial | O modal só tem nome; toda categoria nova de `/categories` é despesa. Edição não persiste no modo real; sem exclusão. |
| 27 | Orçamentos por categoria | `/budgets`, widget "Metas do Mês" em `/` | parcial | Define o limite; o consumo aparece só no dashboard; não persiste no modo real. |
| 28 | Metas (sonhos) e simulação de prazo | `/goals` | **quebrada** sem metas (falta import de `EmptyState`); parcial com metas | Criar meta (admin) com simulação "N meses"; sem editar ou excluir. |
| 29 | Aporte em meta | `/goals` (modal Investir) | parcial | Debita a origem e soma na meta; a conta destino não é creditada. |
| 30 | "Dica da IA" em metas | `/goals` | **simulada** | Texto fixo (`Goals.tsx:212`). |
| 31 | Gamificação: pontos | global | parcial | +10 por qualquer lançamento. |
| 32 | Gamificação: nível, sequência, conquistas | `/gamification`, header | **simulada** | Valores nunca mudam; o header calcula outro nível. |
| 33 | Recompensa sugerida por IA | `/gamification` | parcial | Gemini `getGamificationAdvice`; o erro vira texto persistido; chave `VITE_API_KEY`. |
| 34 | Relatórios mensais | `/reports` | parcial | Totais, fluxo diário, pizza por categoria; ano limitado a 2023–2025. |
| 35 | Membros: convidar, link WhatsApp, código de 6 dígitos, ativação | `/members` → `/login?invite=` | **simulada** | Só funciona no mesmo navegador do admin; não persiste no modo real; "link inválido" nunca é exibido. |
| 36 | Permissões por membro | `/members`, nav inferior, `/goals` | parcial | `canManageTransactions` só esconde o FAB; `canViewReports` não é usado; não há UI para editar. |
| 37 | Indicar o app (share) | Sidebar | ok | `navigator.share` ou cópia de `https://unifinan.app`. |
| 38 | **Notificações in-app** | Sino do header → `/notifications` | parcial | Lista, filtros e marcar como lida funcionam; não há geração de notificações (só mock no demo). |
| 39 | **Push (OneSignal) e preferências de notificação** | `/settings` | inexistente | `notificationService` nunca é inicializado; as preferências só são salvas. A chave REST do OneSignal estaria no bundle. |
| 40 | **Open Finance (Belvo)** | `/settings` > Integrações | inexistente | Botão "Adicionar" sem ação; `belvoService` é 100% mock e não é usado; `connectOpenFinance` não é chamado. Segredos Belvo como `VITE_*`. |
| 41 | Tema claro/escuro | Header (`ThemeToggle`), `/settings` | parcial | Dois estados independentes; as classes `dark:` seguem o SO (Tailwind v4 sem variante de classe). |
| 42 | Ocultar saldo | Header (olho), `/settings` | **simulada** | Alterna a flag; nenhum valor é mascarado. |
| 43 | Idioma (pt-BR/en-US/es-ES) | `/settings` | parcial | Só sidebar, configurações e parte do extrato são traduzidos. |
| 44 | Biometria / PIN | `/settings` | **simulada** | Flag sem uso; PIN `000000` no estado sem UI. |
| 45 | Assistente OpenAI | — | inexistente | `openAIService` não é usado por nenhuma tela; a chave estaria no bundle. |
| 46 | Pagamentos Stripe, Upstash, Sentry, PostHog, câmbio | — | inexistente | Só variáveis em `.env.example`/`env.ts`; nenhum código. `VITE_STRIPE_SECRET_KEY` seria exposta no cliente. |
| 47 | Persistência real (Supabase) | todas | parcial | Transações ok; contas, cartões, metas e categorias com `user_id='u1'`; edição de categoria e orçamento, membros, notificações e gamificação não persistem. |

## Risco de segurança: segredos no bundle

Todo `VITE_*` é inlinado no JavaScript entregue ao navegador. São segredos de servidor e não deveriam existir como `VITE_*`:

| Variável | Onde aparece | Risco |
|---|---|---|
| `VITE_BELVO_SECRET_ID`, `VITE_BELVO_SECRET_PASSWORD` | `.env.example`, `src/shared/config/env.ts:9-10` | Acesso à conta Belvo (dados bancários de usuários). |
| `VITE_STRIPE_SECRET_KEY` | `.env.example`, `env.ts:11` | Controle total da conta Stripe (cobranças e reembolsos). |
| `VITE_UPSTASH_REST_TOKEN` | `.env.example`, `env.ts:13` | Leitura e escrita no Redis. |
| `VITE_ONESIGNAL_API_KEY` | `notificationService.ts:8,129` | Envio de push para todos os usuários. |
| `VITE_OPENAI_API_KEY`, `VITE_GEMINI_API_KEY`/`VITE_API_KEY` | `openAIService.ts:5`, `geminiService.ts:4` | Uso da cota e custos por terceiros. |

Recomendação (fora do escopo desta doc): mover essas chamadas para Edge Functions ou backend e manter no cliente só `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e IDs públicos.
