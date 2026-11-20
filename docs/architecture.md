# Arquitetura do Sistema - Família Finanças

## 1. Visão Geral Técnica
O aplicativo é construído como uma **Single Page Application (SPA)** utilizando **React 19** e **TypeScript**, seguindo o padrão **Feature-Sliced Design (FSD)**. O foco inicial é Mobile-First (Android/iOS via Web), com uma arquitetura preparada para escalar para um backend robusto (Supabase) no futuro.

## 2. Stack Tecnológica
- **Frontend Framework**: React 19
- **Linguagem**: TypeScript 5.x
- **Estilização**: Tailwind CSS v3.4
- **Ícones**: Google Material Symbols
- **Gráficos**: Recharts
- **Roteamento**: React Router v6/v7 (HashRouter)
- **IA Generativa**: Camada LLM agnóstica (`src/shared/api/llm`), hoje OpenRouter (padrão `google/gemini-2.5-flash`)
- **Build Tool**: Vite 5.4.21
- **Code Quality**: ESLint + TypeScript + React plugins
- **Internacionalização**: i18next

## 3. Estrutura de Diretórios (Feature-Sliced Design)
A arquitetura FSD organiza o código em camadas com responsabilidades bem definidas:

```
src/
├── app/                          # 🔷 Camada de Aplicação
│   ├── App.tsx                  # Componente raiz e configuração de rotas
│   ├── layouts/                 # Layouts da aplicação
│   │   ├── BaseLayout.tsx       # Layout padrão com sidebar
│   │   └── AuthLayout.tsx       # Layout para telas de autenticação
│   └── providers/               # Provedores globais
│       └── AppProvider.tsx      # Context API com estado global
│
├── pages/                        # 📄 Camada de Páginas (Rotas)
│   ├── dashboard/               # Página inicial
│   ├── login/                   # Autenticação
│   ├── transactions/            # Lista de transações
│   ├── accounts/                # Gestão de contas
│   ├── cards/                   # Cartões de crédito
│   ├── goals/                   # Metas financeiras
│   ├── gamification/            # Sistema de gamificação
│   ├── notifications/           # Notificações
│   └── security/                # PIN de segurança
│
├── widgets/                      # 🧩 Camada de Widgets (Blocos Compostos)
│   └── dashboard/
│       ├── BalanceCard.tsx      # Card de saldo
│       ├── QuickActions.tsx     # Ações rápidas
│       └── DashboardWidgets.tsx # Grade de widgets
│
├── features/                     # ⚙️ Camada de Features (Funcionalidades)
│   └── (futuro)                 # Isolar features complexas
│
├── entities/                     # 🗂️ Camada de Entidades (Modelos)
│   └── (futuro)                 # Business logic e validações
│
└── shared/                       # 🔧 Camada Compartilhada
    ├── api/                     # Serviços de API
    │   └── aiService.ts + llm/    # IA via provedor LLM (OpenRouter)
    ├── config/                  # Configurações e constantes
    │   ├── constants.ts         # Dados mockados
    │   └── env.ts               # Variáveis de ambiente
    ├── hooks/                   # Hooks customizados
    │   └── useFinancialStats.ts # Estatísticas financeiras
    ├── lib/                     # Bibliotecas externas
    │   ├── supabase.ts          # Cliente Supabase
    │   └── i18n.ts              # Configuração i18next
    ├── types/                   # Definições TypeScript
    │   └── types.ts             # Entidades do domínio
    ├── ui/                      # 🎨 Design System
    │   ├── Button.tsx           # Componente de botão
    │   ├── Icon.tsx             # Wrapper de ícones
    │   ├── Modal.tsx            # Modal reutilizável
    │   └── Sidebar.tsx          # Navegação lateral
    └── utils/                   # Utilitários
        └── dateUtils.ts         # Funções de data

main.tsx                          # 🚀 Entry point
```

## 4. Path Aliases Configurados

```typescript
@app/*      → src/app/*          # Aplicação e providers
@pages/*    → src/pages/*        # Páginas e rotas
@widgets/*  → src/widgets/*      # Widgets compostos
@features/* → src/features/*     # Features isoladas
@entities/* → src/entities/*     # Entidades de negócio
@shared/*   → src/shared/*       # Código compartilhado
```

**Exemplo de uso:**
```typescript
import { AppProvider } from '@app/providers/AppProvider';
import { Dashboard } from '@pages/dashboard';
import { Button } from '@shared/ui';
```

## 5. Fluxo de Dados e Estado
Atualmente, a aplicação utiliza uma abordagem **Client-Side Storage**:

1.  **State**: Todo o estado da aplicação (User, Accounts, Transactions) reside no `AppProvider` (`@app/providers/AppProvider.tsx`).
2.  **Persistence**: O estado é sincronizado com o `localStorage` a cada alteração.
3.  **Actions**: Funções como `addTransaction`, `payCreditCardInvoice` são expostas pelo Contexto para modificar o estado de forma controlada.

### Entidades Principais
*   **Transaction**: Unidade atômica financeira. Pode pertencer a uma Conta (`accountId`) ou a um Cartão de Crédito (`creditCardId`).
*   **CreditCard**: Possui lógica própria de `currentInvoice` (fatura atual). O pagamento de uma fatura gera uma Despesa na Conta Bancária e reduz a `currentInvoice`.
*   **Gamification**: Estado derivado das ações do usuário.

## 6. Princípios de Importação (FSD)

### Regras de Dependência entre Camadas
```
app → pages → widgets → features → entities → shared
```

**Cada camada só pode importar de:**
- Si mesma (mesmo nível)
- Camadas inferiores (à direita)
- **NUNCA** de camadas superiores (à esquerda)

**Exemplos Válidos:**
```typescript
// ✅ Page importa de widgets e shared
import { BalanceCard } from '@widgets/dashboard';
import { Button } from '@shared/ui';

// ✅ Widget importa apenas de shared
import { useAppContext } from '@app/providers/AppProvider';
import { formatCurrency } from '@shared/utils';

// ✅ Shared não importa de ninguém (exceto libs externas)
import { supabase } from 'supabase-js';
```

**Exemplos Inválidos:**
```typescript
// ❌ Shared NÃO pode importar de pages
import { Dashboard } from '@pages/dashboard';

// ❌ Widget NÃO pode importar de pages
import { Login } from '@pages/login';
```

### Barrel Exports
Cada módulo expõe uma interface pública via `index.ts`:

```typescript
// src/shared/ui/index.ts
export { Button } from './Button';
export { Modal } from './Modal';
export { Icon } from './Icon';
export { Sidebar } from './Sidebar';
```

Isso permite importações limpas:
```typescript
import { Button, Modal, Icon } from '@shared/ui';
```

## 7. Escalabilidade (Plano Futuro)
Para a migração para **Supabase**:

1.  **Auth**: Substituir o `MOCK_USER` pelo hook `useSession` do Supabase.
2.  **Database**:
    *   Mover a lógica de persistência do `localStorage` para chamadas assíncronas ao Supabase (`supabase.from('transactions').insert(...)`).
    *   Criar Row Level Security (RLS) para garantir que casais acessem apenas seus dados.
3.  **Real-time**: Utilizar `supabase.channel` para atualizar o dashboard instantaneamente quando o parceiro adicionar um gasto.

## 6. Padrões de Código (SOLID no Frontend)
*   **Single Responsibility**: Componentes de UI (`Button`) não contêm lógica de negócio. Componentes de View (`Dashboard`) orquestram os dados.
*   **Interface Segregation**: As interfaces em `types.ts` são granulares.
*   **Dependency Inversion**: O `aiService` é injetado/chamado pelos componentes, facilitando a substituição por outro provedor de IA se necessário.
