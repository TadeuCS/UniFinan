# TODO - Reestruturação Arquitetural UniFinan

## 📋 Visão Geral
Este documento define o plano passo a passo para reestruturação do projeto UniFinan seguindo os padrões de arquitetura frontend escalável definidos no plano mestre.

**Objetivo**: Migrar de uma estrutura simplificada para uma arquitetura Feature-Sliced Design (FSD) escalável, mantendo o projeto funcional em modo demo (VITE_IS_DEMO_MODE=true) na porta 3000.

---

## 🎯 Estratégia de Execução

### Princípios:
1. **Incremental**: Alterações pequenas e testáveis a cada etapa
2. **Não-Destrutivo**: Criar nova estrutura em paralelo, migrar gradualmente
3. **Verificação Contínua**: Build + Lint após cada fase crítica
4. **Isolamento de Camadas**: Separar domínio, apresentação e infraestrutura

---

## 📁 Nova Estrutura de Diretórios (Feature-Sliced Design)

```
src/
├── app/                    # Configuração global da aplicação
│   ├── providers/         # Context Providers (App, Auth, Theme)
│   ├── routes/            # Configuração de rotas
│   └── styles/            # CSS global, Tailwind config
│
├── pages/                 # Páginas/Rotas da aplicação
│   ├── dashboard/
│   ├── transactions/
│   ├── accounts/
│   ├── credit-cards/
│   ├── goals/
│   ├── gamification/
│   ├── settings/
│   └── auth/
│
├── widgets/               # Blocos complexos de UI (Dashboard Widgets)
│   ├── balance-card/
│   ├── accounts-widget/
│   ├── credit-cards-widget/
│   ├── expenses-chart/
│   └── gamification-widget/
│
├── features/              # Funcionalidades de negócio
│   ├── transactions/
│   │   ├── api/          # Chamadas para serviços
│   │   ├── model/        # Estado, hooks, tipos
│   │   └── ui/           # Componentes específicos
│   ├── accounts/
│   ├── credit-cards/
│   ├── goals/
│   ├── gamification/
│   ├── members/
│   └── auth/
│
├── entities/              # Entidades de domínio
│   ├── transaction/
│   │   ├── model/        # Tipos, interfaces, schemas
│   │   ├── api/          # CRUD operations
│   │   └── ui/           # Componentes de exibição
│   ├── account/
│   ├── credit-card/
│   ├── goal/
│   ├── user/
│   └── category/
│
├── shared/                # Código compartilhado
│   ├── ui/               # Design System (Button, Modal, Icon)
│   ├── lib/              # Bibliotecas (supabase, i18n, storage)
│   ├── api/              # Cliente HTTP, base configs
│   ├── config/           # Constantes, env vars
│   ├── hooks/            # Hooks genéricos
│   ├── utils/            # Funções utilitárias
│   └── types/            # Tipos globais
│
└── index.tsx             # Entry point
```

---

## ✅ FASE 1: Preparação e Setup Inicial

### 1.1 Criar Estrutura de Diretórios Base
- [ ] Criar pasta `src/` na raiz
- [ ] Criar subpastas: `app/`, `pages/`, `widgets/`, `features/`, `entities/`, `shared/`
- [ ] Criar estrutura completa conforme diagrama acima
- [ ] Adicionar arquivos `index.ts` (barrels) em cada pasta

**Verificação**: 
```bash
tree src/ -L 2
```

### 1.2 Configurar Aliases de Path (TypeScript)
- [ ] Atualizar `tsconfig.json` com path aliases:
  ```json
  {
    "compilerOptions": {
      "baseUrl": ".",
      "paths": {
        "@app/*": ["src/app/*"],
        "@pages/*": ["src/pages/*"],
        "@widgets/*": ["src/widgets/*"],
        "@features/*": ["src/features/*"],
        "@entities/*": ["src/entities/*"],
        "@shared/*": ["src/shared/*"]
      }
    }
  }
  ```
- [ ] Atualizar `vite.config.ts` com resolve aliases:
  ```ts
  import { resolve } from 'path';
  export default defineConfig({
    resolve: {
      alias: {
        '@app': resolve(__dirname, './src/app'),
        '@pages': resolve(__dirname, './src/pages'),
        '@widgets': resolve(__dirname, './src/widgets'),
        '@features': resolve(__dirname, './src/features'),
        '@entities': resolve(__dirname, './src/entities'),
        '@shared': resolve(__dirname, './src/shared')
      }
    }
  })
  ```

**Verificação**: Build deve passar sem erros de resolução

---

## ✅ FASE 2: Migrar Camada Shared (Fundação)

### 2.1 Migrar UI Components (Design System)
- [ ] Mover `components/ui/Button.tsx` → `src/shared/ui/button/`
- [ ] Mover `components/ui/Icon.tsx` → `src/shared/ui/icon/`
- [ ] Mover `components/ui/Modal.tsx` → `src/shared/ui/modal/`
- [ ] Mover `components/ui/Sidebar.tsx` → `src/shared/ui/sidebar/`
- [ ] Criar `src/shared/ui/index.ts` exportando todos os componentes

**Atualizar Imports**: Substituir `../../components/ui/Button` por `@shared/ui`

### 2.2 Migrar Bibliotecas e Configurações
- [ ] Mover `lib/supabase.ts` → `src/shared/lib/supabase/`
- [ ] Mover `lib/i18n.ts` → `src/shared/lib/i18n/`
- [ ] Mover `constants.ts` → `src/shared/config/constants.ts`
- [ ] Criar `src/shared/config/env.ts` para variáveis de ambiente

### 2.3 Migrar Types e Utils
- [ ] Mover `types.ts` → `src/shared/types/index.ts`
- [ ] Separar tipos em arquivos específicos:
  - `src/shared/types/transaction.ts`
  - `src/shared/types/account.ts`
  - `src/shared/types/user.ts`
  - etc.
- [ ] Mover `utils/dateUtils.ts` → `src/shared/utils/date/`
- [ ] Mover `hooks/useFinancialStats.ts` → `src/shared/hooks/` (temporário, será refatorado depois)

**Verificação**: 
```bash
npm run build
```

---

## ✅ FASE 3: Migrar Services para Entities API

### 3.1 Criar Entity: Transaction
- [ ] Criar `src/entities/transaction/model/types.ts` (tipos específicos)
- [ ] Criar `src/entities/transaction/api/transactionApi.ts`:
  - Migrar lógica de `databaseService.ts` relacionada a transactions
- [ ] Criar `src/entities/transaction/ui/TransactionCard.tsx` (componente de exibição)

### 3.2 Criar Entity: Account
- [ ] Criar `src/entities/account/model/types.ts`
- [ ] Criar `src/entities/account/api/accountApi.ts`
- [ ] Criar `src/entities/account/ui/AccountCard.tsx`

### 3.3 Criar Entity: CreditCard
- [ ] Criar `src/entities/credit-card/model/types.ts`
- [ ] Criar `src/entities/credit-card/api/creditCardApi.ts`
- [ ] Criar `src/entities/credit-card/ui/CreditCardPreview.tsx`

### 3.4 Criar Entity: User
- [ ] Criar `src/entities/user/model/types.ts`
- [ ] Criar `src/entities/user/api/userApi.ts`

### 3.5 Criar Entity: Category
- [ ] Criar `src/entities/category/model/types.ts`
- [ ] Criar `src/entities/category/api/categoryApi.ts`
- [ ] Criar `src/entities/category/ui/CategoryBadge.tsx`

### 3.6 Criar Entity: Goal
- [ ] Criar `src/entities/goal/model/types.ts`
- [ ] Criar `src/entities/goal/api/goalApi.ts`
- [ ] Criar `src/entities/goal/ui/GoalProgressBar.tsx`

**Verificação**: Build + Lint

---

## ✅ FASE 4: Refatorar Context para Feature Stores

### 4.1 Criar Feature: Auth
- [ ] Criar `src/features/auth/model/useAuth.ts` (hook)
- [ ] Criar `src/features/auth/model/authStore.ts` (estado isolado)
- [ ] Extrair lógica de login/logout de `AppContext.tsx`
- [ ] Criar `src/features/auth/ui/LoginForm.tsx`

### 4.2 Criar Feature: Transactions
- [ ] Criar `src/features/transactions/model/useTransactions.ts`
- [ ] Extrair lógicas: `addTransaction`, `updateTransaction`, `toggleStatus`
- [ ] Criar `src/features/transactions/ui/TransactionForm.tsx`
- [ ] Criar `src/features/transactions/ui/TransactionFilters.tsx`

### 4.3 Criar Feature: Accounts
- [ ] Criar `src/features/accounts/model/useAccounts.ts`
- [ ] Extrair lógicas: `addAccount`, `updateAccount`, `removeAccount`
- [ ] Criar `src/features/accounts/ui/AccountForm.tsx`

### 4.4 Criar Feature: CreditCards
- [ ] Criar `src/features/credit-cards/model/useCreditCards.ts`
- [ ] Extrair lógicas: `addCreditCard`, `payCreditCardInvoice`, `getCardStats`
- [ ] Criar `src/features/credit-cards/ui/CreditCardForm.tsx`

### 4.5 Criar Feature: Goals
- [ ] Criar `src/features/goals/model/useGoals.ts`
- [ ] Extrair lógicas: `addGoal`, `addGoalContribution`
- [ ] Criar `src/features/goals/ui/GoalForm.tsx`

### 4.6 Criar Feature: Gamification
- [ ] Criar `src/features/gamification/model/useGamification.ts`
- [ ] Extrair lógica de pontos, XP, achievements
- [ ] Criar `src/features/gamification/ui/LevelProgressBar.tsx`

### 4.7 Criar App Provider Simplificado
- [ ] Criar `src/app/providers/AppProvider.tsx` que compõe todos os stores
- [ ] Manter `AppContext` legado temporariamente como facade
- [ ] Gradualmente substituir imports diretos do `AppContext` pelos hooks de features

**Verificação**: Build + Test manual de login/logout

---

## ✅ FASE 5: Migrar Pages (Rotas)

### 5.1 Criar Pages Structure
- [ ] Criar `src/pages/dashboard/ui/DashboardPage.tsx`
  - Migrar `components/views/Dashboard.tsx`
- [ ] Criar `src/pages/transactions/ui/TransactionListPage.tsx`
  - Migrar `components/views/TransactionsList.tsx`
- [ ] Criar `src/pages/accounts/ui/AccountsPage.tsx`
  - Migrar de `ManagementViews.tsx`
- [ ] Criar `src/pages/credit-cards/ui/CreditCardsPage.tsx`
- [ ] Criar `src/pages/goals/ui/GoalsPage.tsx`
- [ ] Criar `src/pages/gamification/ui/GamificationPage.tsx`
- [ ] Criar `src/pages/settings/ui/SettingsPage.tsx`
- [ ] Criar `src/pages/auth/ui/LoginPage.tsx`

### 5.2 Configurar Rotas Centralizadas
- [ ] Criar `src/app/routes/index.tsx` com todas as rotas
- [ ] Criar `src/app/routes/ProtectedRoute.tsx`
- [ ] Criar `src/app/routes/PublicRoute.tsx`
- [ ] Atualizar `App.tsx` para usar novo sistema de rotas

**Verificação**: Navegar por todas as páginas manualmente

---

## ✅ FASE 6: Migrar Widgets (Blocos de Dashboard)

### 6.1 Criar Widgets Isolados
- [ ] Criar `src/widgets/balance-card/ui/BalanceCard.tsx`
  - Migrar `components/dashboard/BalanceCard.tsx`
- [ ] Criar `src/widgets/quick-actions/ui/QuickActions.tsx`
  - Migrar `components/dashboard/QuickActions.tsx`
- [ ] Criar `src/widgets/accounts-widget/ui/AccountsWidget.tsx`
  - Migrar de `DashboardWidgets.tsx`
- [ ] Criar `src/widgets/credit-cards-widget/ui/CreditCardsWidget.tsx`
- [ ] Criar `src/widgets/expenses-chart/ui/ExpensesChartWidget.tsx`
- [ ] Criar `src/widgets/gamification-widget/ui/GamificationWidget.tsx`
- [ ] Criar `src/widgets/budgets-widget/ui/BudgetsWidget.tsx`

### 6.2 Integrar Widgets na Dashboard
- [ ] Atualizar `DashboardPage.tsx` para importar widgets de `@widgets/*`
- [ ] Remover imports antigos

**Verificação**: Dashboard deve renderizar todos os cards corretamente

---

## ✅ FASE 7: Migrar Layouts

### 7.1 Criar App Layouts
- [ ] Criar `src/app/layouts/BaseLayout.tsx`
  - Migrar `components/Layout.tsx`
- [ ] Criar `src/app/layouts/AuthLayout.tsx`
  - Migrar `components/layouts/AuthLayout.tsx`
- [ ] Atualizar rotas para usar novos layouts

**Verificação**: Layout e navegação funcionando

---

## ✅ FASE 8: Migrar Services Externos

### 8.1 Criar Shared API Clients
- [ ] Criar `src/shared/api/gemini/geminiClient.ts`
  - Migrar `services/geminiService.ts`
- [ ] Criar `src/shared/api/openai/openaiClient.ts`
  - Migrar `services/openAIService.ts`
- [ ] Criar `src/shared/api/belvo/belvoClient.ts`
  - Migrar `services/belvoService.ts`
- [ ] Criar `src/shared/api/notifications/notificationClient.ts`
  - Migrar `services/notificationService.ts`

### 8.2 Criar Adapters (se necessário)
- [ ] Criar adapters para abstrair APIs externas
- [ ] Implementar pattern de Repository para isolamento

**Verificação**: Testar IA Gemini (sugestões de recompensa)

---

## ✅ FASE 9: Limpeza e Remoção de Código Antigo

### 9.1 Remover Pastas Antigas
- [ ] ⚠️ BACKUP: `git commit -m "Before cleanup"`
- [ ] Deletar `components/` (verificar se tudo foi migrado)
- [ ] Deletar `context/` (AppContext legado)
- [ ] Deletar `services/` (tudo em entities/api ou shared/api agora)
- [ ] Deletar arquivos raiz: `types.ts`, `constants.ts` (movidos para shared)
- [ ] Deletar `hooks/` (movidos para shared ou features)

### 9.2 Atualizar Imports Residuais
- [ ] Buscar por imports com caminhos relativos longos (`../../..`)
- [ ] Substituir por aliases (`@shared`, `@features`, etc.)
- [ ] Usar ferramenta: `grep -r "from '\.\." src/`

**Verificação**: Build sem warnings de imports

---

## ✅ FASE 10: Configuração de Testes (Vitest)

### 10.1 Setup Vitest
- [ ] Instalar: `npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom`
- [ ] Criar `vitest.config.ts`
- [ ] Adicionar scripts no `package.json`:
  ```json
  "test": "vitest",
  "test:ui": "vitest --ui",
  "test:coverage": "vitest --coverage"
  ```

### 10.2 Criar Testes Unitários Básicos
- [ ] Criar `src/shared/utils/date/__tests__/dateUtils.test.ts`
- [ ] Criar `src/entities/transaction/api/__tests__/transactionApi.test.ts`
- [ ] Criar `src/features/auth/model/__tests__/useAuth.test.ts`

**Verificação**: 
```bash
npm run test
```

---

## ✅ FASE 11: Lint e Qualidade de Código

### 11.1 Configurar ESLint
- [ ] Instalar: `npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin`
- [ ] Criar `.eslintrc.json` com regras:
  - Import order (shared → entities → features → widgets → pages → app)
  - Proibir imports circulares
  - Enforce FSD boundaries
- [ ] Adicionar script: `"lint": "eslint src/**/*.{ts,tsx}"`

### 11.2 Executar Lint
- [ ] Rodar: `npm run lint`
- [ ] Corrigir todos os warnings/errors
- [ ] Rodar: `npm run lint -- --fix`

**Verificação**: Zero erros de lint

---

## ✅ FASE 12: Otimizações e Build Final

### 12.1 Code Splitting
- [ ] Implementar lazy loading para páginas:
  ```tsx
  const DashboardPage = lazy(() => import('@pages/dashboard'));
  ```
- [ ] Adicionar Suspense boundaries

### 12.2 Build de Produção
- [ ] Rodar: `npm run build`
- [ ] Verificar tamanho dos chunks (máx. 500kb inicial)
- [ ] Testar bundle em `npm run preview`

### 12.3 Performance Check
- [ ] Lighthouse audit (Score > 90)
- [ ] Verificar lazy loading de rotas
- [ ] Verificar tree-shaking (sem código morto)

**Verificação**: 
```bash
npm run build && npm run preview
# Acessar http://localhost:4173
```

---

## ✅ FASE 13: Documentação Final

### 13.1 Atualizar Documentação
- [ ] Atualizar `docs/architecture.md` com nova estrutura FSD
- [ ] Criar `docs/guidelines/FSD-STRUCTURE.md` explicando camadas
- [ ] Criar `docs/guidelines/IMPORT-RULES.md` com regras de importação
- [ ] Atualizar `README.md` com novos comandos e estrutura

### 13.2 Criar ADR (Architecture Decision Record)
- [ ] Criar `docs/guidelines/ADR-002-FSD-Migration.md`:
  - Razões da migração
  - Benefícios esperados
  - Trade-offs
  - Plano de rollback

---

## 🚨 Checklist Final de Validação

Antes de considerar a migração completa, verificar:

- [ ] ✅ Build passa sem erros: `npm run build`
- [ ] ✅ Lint passa sem erros: `npm run lint`
- [ ] ✅ App roda em modo demo: `npm run dev` (porta 3000)
- [ ] ✅ Login/Logout funciona
- [ ] ✅ Dashboard renderiza todos os widgets
- [ ] ✅ Transações podem ser criadas/editadas
- [ ] ✅ Cartões de crédito funcionam
- [ ] ✅ Metas podem ser criadas
- [ ] ✅ Gamificação exibe corretamente
- [ ] ✅ Navegação entre todas as páginas funciona
- [ ] ✅ LocalStorage persiste dados (modo demo)
- [ ] ✅ IA Gemini responde (se chave configurada)
- [ ] ✅ Todas as páginas de gerenciamento acessíveis
- [ ] ✅ Sem console errors no navegador
- [ ] ✅ Bundle size < 1MB inicial
- [ ] ✅ Lighthouse Score > 85

---

## 📊 Métricas de Sucesso

### Antes da Migração:
- Estrutura: Flat (componentes misturados)
- Imports: Caminhos relativos profundos (`../../../`)
- Reusabilidade: Baixa (componentes acoplados)
- Testabilidade: Difícil (dependências implícitas)

### Depois da Migração:
- Estrutura: Feature-Sliced Design (camadas claras)
- Imports: Aliases absolutos (`@shared`, `@features`)
- Reusabilidade: Alta (UI separado, entities isolados)
- Testabilidade: Fácil (injeção de dependências, mocks)
- Escalabilidade: Pronta para crescer (adicionar features sem conflito)

---

## 🎯 Próximos Passos (Pós-Migração)

Após completar esta reestruturação, o projeto estará pronto para:

1. **Fase 2 do Roadmap**: Implementar Supabase (trocar localStorage por banco real)
2. **Fase 3**: Adicionar testes E2E (Playwright)
3. **Fase 4**: Configurar Storybook para Design System
4. **Fase 5**: CI/CD com GitHub Actions
5. **Fase 6**: Deploy em Vercel/Produção

---

## 📝 Notas de Implementação

### Regras de Importação (FSD):
```
shared → pode ser importado por qualquer camada
entities → pode importar shared
features → pode importar shared + entities
widgets → pode importar shared + entities + features
pages → pode importar tudo exceto app
app → pode importar tudo
```

### Proibido:
- ❌ `entities` importar `features`
- ❌ `features` importar `widgets` ou `pages`
- ❌ Imports circulares entre features
- ❌ UI components em `shared` importando `features`

### Padrão de Nomeação:
- Pastas: `kebab-case` (ex: `credit-cards`)
- Arquivos: `camelCase.tsx` (ex: `useCreditCards.ts`)
- Componentes: `PascalCase` (ex: `CreditCardForm`)

---

## ⚙️ Comandos Úteis Durante Migração

```bash
# Buscar imports antigos
grep -r "from '\.\./" src/

# Buscar uso de AppContext direto (deve ser substituído por hooks)
grep -r "useApp()" src/ | grep -v "features/"

# Verificar arquivos não utilizados
npx depcheck

# Analisar bundle size
npm run build -- --report

# Verificar links quebrados entre módulos
npx madge --circular src/
```

---

**Status**: 🔴 Não Iniciado  
**Data de Criação**: 2024-12-13  
**Última Atualização**: 2024-12-13  
**Responsável**: Arquiteto Frontend  
**Estimativa Total**: 40-60 horas de trabalho  
