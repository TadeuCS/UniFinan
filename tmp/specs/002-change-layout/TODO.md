# TODO - Melhorias Visuais UniFinan

**Última atualização:** 13/12/2025

---

## ✅ Concluídas

- [x] Corrigir typo `totArthurpense` → `totalExpense` em `BalanceCard.tsx`
- [x] Corrigir rotas quebradas `/add` → `/new-transaction` em `BaseLayout.tsx`
- [x] Corrigir rotas quebradas `/add` → `/new-transaction` em `QuickActions.tsx`
- [x] Corrigir `grid-cols-${dynamic}` para `grid-cols-5` fixo em `BaseLayout.tsx`
- [x] Expandir paleta de cores no `tailwind.config.js`
- [x] Adicionar animações CSS em `index.css`
- [x] Adicionar dark mode em `Modal.tsx`
- [x] Adicionar dark mode em `AuthLayout.tsx`
- [x] Adicionar dark mode em `Login.tsx` (parcial - LANDING, CHOOSER, INVITE_FLOW)
- [x] Adicionar dark mode completo em `TransactionsList.tsx`
- [x] Adicionar dark mode completo em `TransactionForm.tsx`
- [x] Criar componentes `Input.tsx` e `Select.tsx` padronizados
- [x] Adicionar variantes `danger` e `warning` ao `Button.tsx`

---

## 🔄 Em Progresso

### Login.tsx - Dark Mode Restante
- [x] Estado `CREATE_EMAIL` - Formulário de email
- [x] Estado `CREATE_NAME` - Formulário de nome
- [x] Botões "Avançar" e "Voltar" - Padronizar com cores primary

---

## 📋 Pendentes - Alta Prioridade

### 1. Páginas de Transações
- [x] `TransactionsList.tsx` - Adicionar dark mode completo
  - [x] Search bar
  - [x] Filter modal
  - [x] Lista de transações
  - [x] Estados vazios
- [x] `TransactionForm.tsx` - Adicionar dark mode completo
  - [x] Inputs e selects
  - [x] Toggles e switches
  - [x] Botões de ação
  - [x] Camera/Scan modal

### 2. Widgets do Dashboard
- [x] `AccountsWidget` - Verificar contraste em dark mode
- [x] `CreditCardsWidget` - Ajustar gradientes para dark mode
- [x] `BudgetsWidget` - Ajustar progress bars
- [x] `ExpensesChartWidget` - Ajustar tooltip do gráfico

### 3. Componentes Compartilhados
- [x] `Button.tsx` - Adicionar variante `danger` e `warning`
- [x] `Icon.tsx` - Verificar se precisa ajustes
- [x] Criar componente `Input.tsx` padronizado
- [x] Criar componente `Select.tsx` padronizado

---

## 📋 Pendentes - Média Prioridade

### 4. Sistema de Tema
- [x] Criar hook `useTheme()` para gerenciar dark/light mode
- [x] Criar componente `ThemeToggle` (botão sol/lua)
- [x] Adicionar toggle no header da aplicação
- [x] Persistir preferência no `localStorage`
- [x] Detectar preferência do sistema (`prefers-color-scheme`)

### 5. Páginas de Configurações
- [x] `SettingsView.tsx` - Dark mode
- [x] `SettingsView.tsx` - Switches unificados ao padrão de transações
- [x] `MembersView.tsx` - Dark mode
- [x] `AccountsListView.tsx` - Dark mode
- [x] `CardsListView.tsx` - Dark mode
- [x] `CategoriesView.tsx` - Dark mode
- [x] `BudgetsView.tsx` - Dark mode
- [x] `ReportsView.tsx` - Dark mode

### 6. Páginas de Goals e Gamification
- [x] `Goals.tsx` - Verificar dark mode
- [x] `Gamification.tsx` - Verificar dark mode

---

## 📋 Pendentes - Baixa Prioridade

### 7. Melhorias de UX
- [x] Implementar skeleton loaders nas listas
- [x] Adicionar animações de entrada em cards
- [x] Melhorar feedback visual em botões (ripple effect)
- [x] Adicionar haptic feedback em ações importantes

### 8. Acessibilidade
- [x] Verificar contraste WCAG AA em todas as cores
- [x] Adicionar `aria-labels` em botões de ícone
- [x] Testar navegação por teclado
- [x] Adicionar focus rings visíveis

### 9. Performance Visual
- [x] Otimizar animações para 60fps
- [x] Usar `will-change` em elementos animados
- [x] Lazy load de componentes pesados (gráficos)
- [x] Reduzir repaints no scroll

---

## 📝 Notas Técnicas

### Padrão de Classes Dark Mode
```tsx
// Background
className="bg-white dark:bg-slate-800"     // Cards
className="bg-slate-50 dark:bg-slate-900"  // Page background

// Text
className="text-slate-800 dark:text-white" // Headings
className="text-slate-800 dark:text-slate-200" // Body
className="text-slate-800 dark:text-slate-200" // Muted

// Borders
className="border-slate-200 dark:border-slate-700"
className="border-slate-100 dark:border-slate-800"

// Hover states
className="hover:bg-slate-100 dark:hover:bg-slate-700"
```

### Cores Semânticas Disponíveis
- `primary-*` - Verde (ações principais)
- `secondary-*` - Slate (elementos neutros)
- `accent-*` - Indigo (destaques)
- `success-*` - Green (sucesso)
- `warning-*` - Amber (alertas)
- `danger-*` - Red (erros/exclusão)

---

## 🎯 Meta Final

- [x] **100% cobertura dark mode** em todos os componentes (atual: ~100%)
- [ ] **Zero bugs visuais** conhecidos
- [ ] **WCAG AA compliance** em contraste de cores
- [ ] **Consistência visual** em toda a aplicação
