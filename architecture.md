# Arquitetura do Sistema - Família Finanças

## 1. Visão Geral Técnica
O aplicativo é construído como uma **Single Page Application (SPA)** utilizando **React 19** e **TypeScript**. O foco inicial é Mobile-First (Android/iOS via Web), com uma arquitetura preparada para escalar para um backend robusto (Supabase) no futuro.

## 2. Stack Tecnológica
- **Frontend Framework**: React 19
- **Linguagem**: TypeScript 5.x
- **Estilização**: Tailwind CSS v3.4
- **Ícones**: Google Material Symbols
- **Gráficos**: Recharts
- **Roteamento**: React Router v6/v7
- **IA Generativa**: Google GenAI SDK (Gemini 2.5 Flash)
- **Build Tool**: Vite (implícito no ambiente)

## 3. Estrutura de Diretórios (Feature-Sliced Simplificado)
A estrutura visa desacoplar a lógica de negócio da interface do usuário.

```
/
├── components/
│   ├── ui/           # Componentes "Dumb" e reutilizáveis (Button, Modal, Icon)
│   ├── views/        # Componentes "Smart" que compõem telas inteiras (Dashboard, Forms)
│   └── Layout.tsx    # Estrutura base (Header, Navigation)
├── context/
│   └── AppContext.tsx # Gerenciamento de Estado Global (Store Pattern)
├── services/
│   └── geminiService.ts # Camada de integração com APIs externas
├── types.ts          # Definições de Entidades e Interfaces do Domínio
├── constants.ts      # Dados Mockados e Configurações Estáticas
├── App.tsx           # Configuração de Rotas e Providers
└── index.tsx         # Ponto de entrada
```

## 4. Fluxo de Dados e Estado
Atualmente, a aplicação utiliza uma abordagem **Client-Side Storage**:

1.  **State**: Todo o estado da aplicação (User, Accounts, Transactions) reside no `AppContext`.
2.  **Persistence**: O estado é sincronizado com o `localStorage` a cada alteração.
3.  **Actions**: Funções como `addTransaction`, `payCreditCardInvoice` são expostas pelo Contexto para modificar o estado de forma controlada.

### Entidades Principais
*   **Transaction**: Unidade atômica financeira. Pode pertencer a uma Conta (`accountId`) ou a um Cartão de Crédito (`creditCardId`).
*   **CreditCard**: Possui lógica própria de `currentInvoice` (fatura atual). O pagamento de uma fatura gera uma Despesa na Conta Bancária e reduz a `currentInvoice`.
*   **Gamification**: Estado derivado das ações do usuário.

## 5. Escalabilidade (Plano Futuro)
Para a migração para **Supabase**:

1.  **Auth**: Substituir o `MOCK_USER` pelo hook `useSession` do Supabase.
2.  **Database**:
    *   Mover a lógica de persistência do `localStorage` para chamadas assíncronas ao Supabase (`supabase.from('transactions').insert(...)`).
    *   Criar Row Level Security (RLS) para garantir que casais acessem apenas seus dados.
3.  **Real-time**: Utilizar `supabase.channel` para atualizar o dashboard instantaneamente quando o parceiro adicionar um gasto.

## 6. Padrões de Código (SOLID no Frontend)
*   **Single Responsibility**: Componentes de UI (`Button`) não contêm lógica de negócio. Componentes de View (`Dashboard`) orquestram os dados.
*   **Interface Segregation**: As interfaces em `types.ts` são granulares.
*   **Dependency Inversion**: O `geminiService` é injetado/chamado pelos componentes, facilitando a substituição por outro provedor de IA se necessário.
