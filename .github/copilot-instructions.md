# UniFinan - Copilot Instructions

## Architecture Overview

This is a **React 19 + TypeScript** SPA using **Feature-Sliced Design (FSD)** architecture. The app is a family finance management tool (PWA, mobile-first) with gamification.

### Layer Hierarchy (strict import rules)
```
app → pages → widgets → features → entities → shared
```
Each layer can **only import from lower layers** (right side). Never import upward.

### Path Aliases (configured in tsconfig.json)
```typescript
@app/*      → src/app/        // Providers, layouts, root config
@pages/*    → src/pages/      // Route pages
@widgets/*  → src/widgets/    // Composite dashboard widgets
@features/* → src/features/   // Complex isolated features
@entities/* → src/entities/   // Business entities (model, api, ui)
@shared/*   → src/shared/     // Reusable code (ui, hooks, utils, types)
```

## Key Patterns

### State Management
All app state lives in `AppProvider` (`src/app/providers/AppProvider.tsx`):
- Uses React Context API with localStorage persistence
- Actions like `addTransaction`, `payCreditCardInvoice` are exposed via context
- Supports **demo mode** (`VITE_IS_DEMO_MODE=true`) vs **real mode** (Supabase)

### UI Components
Import from `@shared/ui` barrel export. Available components:
`Button`, `Card`, `Modal`, `Icon`, `IconButton`, `Input`, `Select`, `Switch`, `Badge`, `Avatar`, `EmptyState`, `DateNavigator`, `CategorySelector`, `SegmentedControl`, `StatCard`, `ThemeToggle`, `Sidebar`

```typescript
import { Button, Card, Modal } from '@shared/ui';
```

### Type Definitions
Domain types in `@shared/types`:
- `Transaction` (EXPENSE | INCOME | TRANSFER)
- `Account`, `CreditCard`, `Goal`, `Category`
- Always use these types, never create inline alternatives

### Widget Composition
Dashboard widgets (`src/widgets/DashboardWidgets.tsx`) follow a consistent pattern:
```typescript
export const MyWidget: React.FC<{ data: DataType[] }> = ({ data }) => (
  <div className="h-full flex flex-col">
    {/* Header with title + action link */}
    <div className="flex justify-between items-end mb-3 px-1">
      <h3 className="font-bold text-slate-700 dark:text-white text-sm">Title</h3>
      <Link to="/route" className="text-primary-600 text-xs font-bold">Action</Link>
    </div>
    {/* Scrollable content with snap behavior */}
    <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x">
      {data.map((item, index) => (
        <div key={item.id} className="snap-start min-w-[150px] animate-slide-in-up" 
             style={{ animationDelay: `${index * 100}ms` }}>
          {/* Item content */}
        </div>
      ))}
    </div>
  </div>
);
```

**Common Tailwind patterns in this project:**
- Cards: `bg-white dark:bg-slate-800 rounded-[2rem] shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700`
- Interactive items: `active:scale-95 transition-transform hover:translate-y-[-2px]`
- Progress bars: `bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden shadow-inner`
- Horizontal scroll: `overflow-x-auto no-scrollbar snap-x` with children `snap-start min-w-[150px]`
- Staggered animations: `animate-slide-in-up` + `style={{ animationDelay: \`${index * 100}ms\` }}`

### Internationalization
Uses **i18next** with `pt-BR` and `en` locales. Translations in `src/shared/lib/i18n.ts`.
```typescript
import { useTranslation } from 'react-i18next';
const { t } = useTranslation();
// Use: t('sidebar.dashboard'), t('common.save')
```

## Development Commands
```bash
npm run dev      # Start dev server (Vite)
npm run build    # TypeScript check + production build
npm run lint     # ESLint check
npm run lint:fix # Auto-fix lint issues
```

## Environment Variables
Create `.env` from `.env.example`. Key vars:
- `VITE_GEMINI_API_KEY` - Google Gemini AI
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` - Supabase backend
- `VITE_IS_DEMO_MODE` - `true` for localStorage-only mode

## Code Conventions

1. **Barrel exports**: Every module folder has `index.ts` exporting public API
2. **Component files**: One component per file, PascalCase naming
3. **Icons**: Use Google Material Symbols via `<Icon name="icon_name" />`
4. **Styling**: Tailwind CSS only (no CSS modules), mobile-first responsive
5. **Routing**: HashRouter with protected routes via `ProtectedRoute` wrapper
6. **No hard deletes**: Transactions use soft delete for audit trail

## Testing Strategy (Planned)

### Unit Tests (Vitest + React Testing Library)
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```
- Test business logic in hooks (`useFinancialStats`, parsers, utils)
- Test components in isolation with mocked context
- Place tests in `__tests__` folders within each layer
- Target: >80% coverage on `@shared/utils` and `@shared/hooks`

**Mocking AppProvider for component tests:**
```typescript
// __tests__/helpers/mockAppContext.tsx
import { AppContext } from '@app/providers/AppProvider';

const mockAppValue = {
  user: { id: '1', name: 'Test User' },
  accounts: [{ id: 'acc1', name: 'Checking', balance: 1000, type: 'CHECKING' }],
  transactions: [],
  addTransaction: vi.fn(),
  isDemoMode: true,
  // ... other required context values
};

export const MockAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AppContext.Provider value={mockAppValue}>{children}</AppContext.Provider>
);

// Usage in tests:
render(<MyComponent />, { wrapper: MockAppProvider });
```

### UI/E2E Tests (Playwright)
```bash
npm install -D playwright @playwright/test
```
- Critical user flows: Login, Create Transaction, Pay Invoice
- Run against staging environment
- Use Page Object Model for maintainability

### Test File Naming
```
src/shared/utils/__tests__/dateUtils.test.ts
src/shared/hooks/__tests__/useFinancialStats.test.tsx
e2e/transactions.spec.ts
```

## Debugging & Development Workflow

### Browser DevTools
- **React DevTools**: Inspect component tree and context state
- **Application tab**: View localStorage data (keys: `unifinan_state`, `unifinan_theme`)
- Use `VITE_IS_DEMO_MODE=true` to work with mock data without Supabase

### Common Issues
- **Import errors**: Check FSD layer rules - ensure no upward imports
- **Missing translations**: Add keys to both `pt-BR` and `en` in `src/shared/lib/i18n.ts`
- **Type errors**: Domain types live in `@shared/types` - import from there

### Hot Module Replacement
Vite HMR preserves React state. If state becomes stale during development:
1. Clear localStorage via DevTools
2. Hard refresh (`Ctrl+Shift+R`)

### Debugging State
```typescript
// Temporary debug in any component
const appState = useApp();
console.log('Current state:', appState);
```

## Documentation
- `docs/architecture.md` - Technical architecture details
- `docs/CONSTITUTION.md` - Product principles and business rules
- `docs/UI_COMPONENTS_GUIDE.md` - Component usage examples
