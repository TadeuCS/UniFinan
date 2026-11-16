# Contrato da Fase 2L (lógica, dados e segurança)

APIs novas ou alteradas que as fases de tela 2A–2D devem consumir. IDs `B*` vêm de `docs/telas/README.md`.

## 1. AppProvider (`useApp()`)

```ts
// Transações
addTransaction(tx: Omit<Transaction,'id'|'userId'|'status'> & { status?: TransactionStatus }, options?: TransactionOptions): void
updateTransaction(tx: Transaction): void                      // recalcula saldo (reverte o antigo, aplica o novo)
deleteTransaction(id: string, scope?: 'ONE' | 'SERIES'): void  // reverte saldo; SERIES apaga parcelas/ocorrências com o mesmo parentTransactionId
toggleTransactionStatus(id: string, date?: string): void       // PENDING <-> COMPLETED, ajusta saldo
addTransfer(fromAccountId, toAccountId, amount, description, date, options?): void   // debita origem e credita destino
addGoalContribution(goalId, amount, sourceAccountId, targetAccountId, date): void    // TRANSFER source -> target, soma na meta
payCreditCardInvoice(cardId, accountId, amount, date): void    // baixa só faturas deste cartão (mais antiga primeiro); parcial reduz o valor

// Tema (fonte única)
settings.theme: 'light' | 'dark' | 'system'
setTheme(theme: ThemeSetting): void
resolvedTheme: 'light' | 'dark'
```

Comportamentos que a UI deve conhecer:

- **Parcelado** (`recurrence.type='INSTALLMENT'`): `amount` é o **total**; é dividido em `occurrences` parcelas (centavos exatos, resto na 1ª), descrição `"X (i/N)"`, `installmentCurrent/Total`. Mínimo 2, máximo 60. Parcelas futuras nascem `PENDING`.
- **Fixo** (`'RECURRING'`): repete o mesmo valor. `isInfinite` gera um horizonte fixo (mensal 12, semanal 26, diário 30, anual 3); não há geração contínua. Com `occurrences`, gera N.
- Toda a série compartilha `parentTransactionId` (id da 1ª). A 2B pode oferecer "excluir só esta" / "excluir toda a série" (`scope`).
- **Compra no cartão** (`creditCardId`) nunca mexe em saldo e entra como `COMPLETED` na 1ª ocorrência. O dinheiro sai no pagamento da fatura.
- **Faturas** (`categoryId 'bill'`, `invoiceCardId`) e **pagamentos** (`'pay'`) são memo/liquidação: **não entram** em receita/despesa, gráfico ou orçamento. Exclua-os de qualquer lista de "gastos" que a UI calcule por conta própria (helpers: `isInvoiceBill`, `isInvoicePayment`, `isInvoiceSettlement` em `@shared/lib/finance`).
- `creditCards[i].currentInvoice` agora é **derivado** (fatura aberta); pode ser lido direto (resolve B15 sem mudança de lógica).
- `getCardStats(cardId).openInvoiceAmount` tem limite superior (B14).
- `user.points` e `gamification.level` são derivados dos mesmos pontos (1000 pts/nível). `gamification.currentStreak` e `achievements[].unlocked` são recalculados dos dados (B32). Header, Dashboard e Conquistas devem ler **só** `gamification.level` (ou `levelFromPoints`).
- `logout()` no demo só zera `user`; os dados permanecem (B11). No modo real limpa os dados em memória e mantém as preferências.
- `ProtectedRoute`/`PublicRoute` esperam `isAuthLoading` e preservam o deep link via `location.state.from` (B26). Ao redirecionar para `/login` use `navigate('/login', { state: { from: location } })` se criar novos guards.
- Categorias: `addCategory`/`updateCategory` persistem também no modo real, incluindo `budgetLimit` (B20). O **modal de categoria com tipo/ícone/cor** continua sendo tarefa de UI da 2D (`Category` já tem `type`, `icon`, `color`).

## 2. Hooks (`@shared/hooks`)

```ts
const { money, isHidden, masked } = useMoney();
money(1234.5)                       // "R$ 1.234,50" ou "R$ •••••" se settings.isBalanceHidden
money(v, { signed: true })          // "+R$ 10,00" para positivos
money(v, { cents: false })
money(v, { forceShow: true })       // ignora a máscara (campos de digitação)

const { theme, preference, setTheme, toggleTheme } = useTheme();
// theme = efetivo ('light'|'dark'); preference = 'light'|'dark'|'system'. Mesmo estado do ThemeToggle e de Settings.

useFinancialStats(selectedDate, showProvisioned)  // mesma assinatura; agora sem dupla contagem de cartão (B10)
```

**Regra:** todo valor monetário exibido deve passar por `useMoney().money()`. Fora de componentes, use `formatMoney(value, { hidden, locale })` de `@shared/lib/money`.

## 3. Datas locais (`@shared/lib/date`)

```ts
toLocalISODate(d = new Date()): string        // 'AAAA-MM-DD' local (valor de <input type=date>)
parseLocalDate('AAAA-MM-DD'): Date            // meio-dia LOCAL (não vira o dia anterior)
localDateToStorageISO('AAAA-MM-DD'): string   // use em Transaction.date ao salvar do formulário
dayOf(storedIso): string                      // dia pretendido de uma data salva (trata dados legados em UTC 00:00)
storedToLocalDate(storedIso): Date
addPeriod(date, 'DAILY'|'WEEKLY'|'MONTHLY'|'YEARLY', n): Date
monthRange(ref): { start, next }              // use start <= d && d < next
```

Substituir nas telas: `new Date().toISOString().split('T')[0]` por `toLocalISODate()`, e `new Date(date).toISOString()` por `localDateToStorageISO(date)` (TransactionForm, Goals, CreditCardForm, AccountForm, InvoiceImport). Para exibir/agrupar/filtrar por dia use `dayOf(t.date)`. Dados antigos em UTC meia-noite são migrados no carregamento.

## 4. Tipos novos/alterados (`@shared/types`)

- `Transaction.toAccountId?: string` (destino da TRANSFER).
- `Transaction.invoiceCardId?: string` (fatura/pagamento de um cartão).
- `Transaction.parentTransactionId?: string` (série; já existia, agora preenchido).
- `AppSettings.theme: ThemeSetting` (`'light' | 'dark' | 'system'`). Dados salvos com `'LIGHT'/'DARK'` são migrados.
- `ALL_DASHBOARD_CARDS` e `DEFAULT_DASHBOARD_LAYOUT` em `@shared/config/constants` (layout padrão agora inclui `GAMIFICATION`; B31). A 2A implementa mostrar/ocultar com `updateDashboardLayout`.

## 5. O que cada fase deve fazer

**2A (shell/widgets/dashboard)**
- Trocar formatação de valores por `useMoney()` (BalanceCard, widgets de contas/cartões/orçamentos).
- Header e widgets: ler nível de `gamification.level` (remover `Math.floor(user.points/1000)+1` de `BaseLayout.tsx`).
- Organizar cards usando `ALL_DASHBOARD_CARDS` / `updateDashboardLayout`.
- `ThemeToggle` e o botão de saldo já usam o estado único; nada a mudar na lógica.

**2B (transações)**
- Form: campo **Conta de destino** em TRANSFER (obrigatório, diferente da origem) chamando `addTransfer(from, to, ...)`; recorrência visível já chega ao provider via `options.recurrence`.
- Datas: `localDateToStorageISO(date)` e `toLocalISODate()`.
- Edição: remover `transactions` das deps do efeito que preenche o formulário (B24); botão **Excluir** com confirmação chamando `deleteTransaction(id, scope)`.
- Listas/extrato: valores via `useMoney()`; ignorar `isInvoiceSettlement` ao somar "gastos"; agrupar por `dayOf`.
- InvoiceImport (B9): criar compras com `creditCardId` do cartão escolhido; datas com `localDateToStorageISO`.

**2C (contas, cartões, metas, conquistas)**
- Cartões: usar `getCardStats` / `card.currentInvoice`; pagamento só via `payCreditCardInvoice`. O valor sugerido do pagamento pode somar as faturas `PENDING` do cartão (`invoiceCardIdOf`).
- Metas: aporte com conta destino já credita o destino; excluir a transação de aporte devolve o valor da meta.
- Conquistas: ler `gamification.level/currentStreak/achievements` (derivados).
- Datas: `toLocalISODate()`.

**2D (settings/auth/gestão)**
- Settings: tema via `useTheme()` (pode oferecer 'Sistema'); `ManagementViews.tsx` já usa `resolvedTheme` (ajuste mínimo feito na 2L, linhas ~582-656).
- Valores (relatórios, contas, cartões, orçamentos) via `useMoney()`. Orçamentos com gasto/%: usar `useFinancialStats().budgetsData`.
- Relatórios (B19): anos dinâmicos a partir de `transactions` (use `dayOf`).
- Modal de categoria com tipo/ícone/cor chamando `addCategory`/`updateCategory` (agora persistem).

## 6. Segurança e ambiente (B7, B8)

- Removidos do cliente: `belvoService`, `notificationService` (OneSignal REST), `openAIService`. Nenhum era importado. `ENV` (`@shared/config/env`) e `.env.example` só têm Supabase URL/anon key, `VITE_GEMINI_API_KEY` e flags de demo.
- `VITE_OPENROUTER_API_KEY` (token de desenvolvimento no `.env.example`, será revogado e rotacionado antes do deploy) continua exposta no bundle (risco conhecido, comentado no `.env.example`): mover as chamadas ao LLM para uma Edge Function e remover a variável do cliente. Belvo/Stripe/Upstash/OneSignal/OpenAI, se voltarem, devem viver só em Edge Functions.
- `aiService` (provedor OpenRouter) lê `VITE_OPENROUTER_API_KEY` (B7, antes `VITE_GEMINI_API_KEY`).
- Modo real: as gravações usam o `user_id` da sessão (B6). Categorias gravam `budget_limit`.

## 7. Pendências de banco (modo real)

- `transactions.to_account_id` e `transactions.parent_transaction_id` **não** são gravadas (colunas podem não existir). O saldo do destino é persistido via `accounts`, mas ao recarregar a transferência perde o destino e a série perde o agrupamento até existir migração (`ALTER TABLE transactions ADD COLUMN to_account_id uuid, ADD COLUMN parent_transaction_id uuid;` e incluir nos inserts de `databaseService`).
- `invoiceCardId` também não é gravada; em dados do banco o cartão da fatura é inferido pela descrição `"Fatura <nome>"`.

## 8. Não coberto pela 2L

B1 (já corrigido), B2, B3, B9, B15 (UI; o dado derivado já existe), B18, B19, B21, B22, B23, B24, B27, B29, B30, B33, B34 e B35 ficam com as telas. `vite.config.ts` tem `manualChunks` que quebra o build de produção em runtime (`Cannot set properties of undefined (setting 'Activity')`); fora do escopo, registrar como backlog.
