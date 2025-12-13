# ✅ TODO - Internacionalização (i18n) UniFinan

> **IMPORTANTE:** Este documento lista todas as tarefas necessárias para implementar a internacionalização completa do UniFinan.
> 
> **Aguardando confirmação para iniciar os trabalhos.**

---

## 📋 Sumário de Tarefas

| Fase | Tarefas | Status |
|------|---------|--------|
| Fase 1 - Infraestrutura | 5 tarefas | ⏳ Pendente |
| Fase 2 - Traduções pt-BR | 14 tarefas | ⏳ Pendente |
| Fase 3 - Componentes Alta Criticidade | 6 tarefas | ⏳ Pendente |
| Fase 4 - Componentes Média Criticidade | 5 tarefas | ⏳ Pendente |
| Fase 5 - Componentes Baixa Criticidade | 4 tarefas | ⏳ Pendente |
| Fase 6 - Traduções Outros Idiomas | 2 tarefas | ⏳ Pendente |
| Fase 7 - Validação e Testes | 3 tarefas | ⏳ Pendente |

**Total: 39 tarefas**

---

## 🔨 Fase 1: Infraestrutura i18n

### 1.1 Criar estrutura de diretórios
- [ ] Criar pasta `src/shared/lib/i18n/`
- [ ] Criar pasta `src/shared/lib/i18n/locales/pt-BR/`
- [ ] Criar pasta `src/shared/lib/i18n/locales/en-US/`
- [ ] Criar pasta `src/shared/lib/i18n/locales/es-ES/`

### 1.2 Criar arquivos de configuração
- [ ] Criar `src/shared/lib/i18n/config.ts` - Configuração principal do i18next
- [ ] Criar `src/shared/lib/i18n/index.ts` - Barrel export
- [ ] Criar `src/shared/lib/i18n/types.ts` - Tipagem TypeScript

### 1.3 Atualizar imports no projeto
- [ ] Atualizar `src/main.tsx` para usar nova estrutura
- [ ] Remover arquivo antigo `src/shared/lib/i18n.ts` após migração

---

## 📝 Fase 2: Criar Arquivos de Tradução pt-BR

### 2.1 Arquivos JSON (pt-BR)
- [ ] Criar `locales/pt-BR/common.json` - Botões, labels, status comuns
- [ ] Criar `locales/pt-BR/auth.json` - Login, cadastro, convites
- [ ] Criar `locales/pt-BR/dashboard.json` - Dashboard e widgets
- [ ] Criar `locales/pt-BR/transactions.json` - Transações e extrato
- [ ] Criar `locales/pt-BR/accounts.json` - Contas bancárias
- [ ] Criar `locales/pt-BR/credit-cards.json` - Cartões de crédito
- [ ] Criar `locales/pt-BR/goals.json` - Sonhos e metas
- [ ] Criar `locales/pt-BR/gamification.json` - Gamificação
- [ ] Criar `locales/pt-BR/settings.json` - Configurações
- [ ] Criar `locales/pt-BR/members.json` - Membros da família
- [ ] Criar `locales/pt-BR/categories.json` - Categorias
- [ ] Criar `locales/pt-BR/budgets.json` - Orçamentos
- [ ] Criar `locales/pt-BR/sidebar.json` - Menu lateral
- [ ] Criar `locales/pt-BR/validation.json` - Mensagens de erro

### 2.2 Barrel Export
- [ ] Criar `locales/pt-BR/index.ts` - Export de todos os JSONs

---

## 🔴 Fase 3: Atualizar Componentes - Alta Criticidade

### 3.1 Páginas de Autenticação
- [ ] Atualizar `src/pages/auth/ui/Login.tsx`
  - Landing page texts
  - Botões de login (Google, Email)
  - Fluxo de convite
  - Mensagens de erro
  - Criação de perfil

### 3.2 Páginas de Transações
- [ ] Atualizar `src/pages/transactions/ui/TransactionForm.tsx`
  - Labels de formulário
  - Tipos de transação (Despesa, Receita, Transferência)
  - Status (Efetivado, Pendente)
  - Recorrência
  - Mensagens de validação

### 3.3 Páginas de Contas
- [ ] Atualizar `src/pages/accounts/ui/AccountForm.tsx`
  - Formulário de conta
  - Tipos de conta
  - Preview de saldo
  - Confirmação de exclusão

### 3.4 Páginas de Cartões
- [ ] Atualizar `src/pages/credit-cards/ui/CreditCardForm.tsx`
  - Formulário de cartão
  - Cores do cartão
  - Fatura e pagamento
  - Edição de lançamentos

### 3.5 Páginas de Metas
- [ ] Atualizar `src/pages/goals/ui/Goals.tsx`
  - Formulário de criação
  - Modal de contribuição
  - Cards de progresso
  - Empty state

### 3.6 Páginas de Configuração
- [ ] Atualizar `src/pages/settings/ui/ManagementViews.tsx`
  - MembersView - Gestão de membros
  - AccountsListView - Lista de contas
  - CardsListView - Lista de cartões
  - CategoriesView - Categorias
  - BudgetsView - Orçamentos
  - SettingsView - Configurações gerais
  - ReportsView - Relatórios

---

## 🟡 Fase 4: Atualizar Componentes - Média Criticidade

### 4.1 Widgets do Dashboard
- [ ] Atualizar `src/widgets/DashboardWidgets.tsx`
  - AccountsWidget
  - CreditCardsWidget
  - BudgetsWidget
  - ExpensesChartWidget

### 4.2 Componentes de Balance
- [ ] Atualizar `src/widgets/balance-card/ui/BalanceCard.tsx`
  - Labels de saldo
  - Entradas/Saídas
  - Resultado do mês

### 4.3 Gamificação
- [ ] Atualizar `src/pages/gamification/ui/Gamification.tsx`
  - Títulos e subtítulos
  - Níveis e pontos
  - Conquistas
  - Sugestão de recompensa

### 4.4 Importação de Fatura
- [ ] Atualizar `src/pages/transactions/ui/InvoiceImport.tsx`
  - Instruções de upload
  - Confirmação de itens

### 4.5 Dashboard Principal
- [ ] Atualizar `src/pages/dashboard/ui/Dashboard.tsx`
  - Modal de personalização
  - Títulos de widgets

---

## 🟢 Fase 5: Atualizar Componentes - Baixa Criticidade

### 5.1 Layout e Navegação
- [ ] Atualizar `src/app/layouts/BaseLayout.tsx`
  - Labels de navegação inferior
  - Aria-labels de acessibilidade
  - Nível do usuário

### 5.2 Ações Rápidas
- [ ] Atualizar `src/widgets/quick-actions/ui/QuickActions.tsx`
  - Labels das ações

### 5.3 Sidebar (Revisão)
- [ ] Revisar `src/shared/ui/Sidebar.tsx`
  - Verificar se todas as chaves usam nova estrutura
  - Atualizar mensagem de compartilhamento

### 5.4 Componentes Shared
- [ ] Revisar componentes em `src/shared/ui/`
  - Verificar se há textos hardcoded
  - CategorySelector (addLabel)
  - EmptyState (props passadas pelos pais)

---

## 🌐 Fase 6: Traduções Outros Idiomas

### 6.1 Inglês (en-US)
- [ ] Copiar estrutura de pt-BR para en-US
- [ ] Traduzir todos os 14 arquivos JSON
- [ ] Criar `locales/en-US/index.ts`

### 6.2 Espanhol (es-ES)
- [ ] Copiar estrutura de pt-BR para es-ES
- [ ] Traduzir todos os 14 arquivos JSON
- [ ] Criar `locales/es-ES/index.ts`

---

## 🧪 Fase 7: Validação e Testes

### 7.1 Testes Manuais
- [ ] Testar todos os fluxos em pt-BR
- [ ] Testar todos os fluxos em en-US
- [ ] Testar todos os fluxos em es-ES
- [ ] Verificar truncamento de textos longos

### 7.2 Revisão de Código
- [ ] Garantir que não há mais strings hardcoded
- [ ] Verificar consistência de chaves i18n
- [ ] Validar tipagem TypeScript

### 7.3 Documentação
- [ ] Atualizar README se necessário
- [ ] Documentar processo de adicionar novas traduções

---

## 📊 Arquivos a Modificar (Resumo)

### Novos Arquivos (42 arquivos)
```
src/shared/lib/i18n/
├── index.ts
├── config.ts
├── types.ts
└── locales/
    ├── pt-BR/ (15 arquivos)
    │   ├── index.ts
    │   └── *.json (14 arquivos)
    ├── en-US/ (15 arquivos)
    │   ├── index.ts
    │   └── *.json (14 arquivos)
    └── es-ES/ (15 arquivos)
        ├── index.ts
        └── *.json (14 arquivos)
```

### Arquivos a Modificar (14 arquivos)
```
src/main.tsx
src/app/layouts/BaseLayout.tsx
src/pages/auth/ui/Login.tsx
src/pages/transactions/ui/TransactionForm.tsx
src/pages/transactions/ui/InvoiceImport.tsx
src/pages/accounts/ui/AccountForm.tsx
src/pages/credit-cards/ui/CreditCardForm.tsx
src/pages/goals/ui/Goals.tsx
src/pages/gamification/ui/Gamification.tsx
src/pages/dashboard/ui/Dashboard.tsx
src/pages/settings/ui/ManagementViews.tsx
src/widgets/DashboardWidgets.tsx
src/widgets/balance-card/ui/BalanceCard.tsx
src/widgets/quick-actions/ui/QuickActions.tsx
```

### Arquivos a Remover (1 arquivo)
```
src/shared/lib/i18n.ts (após migração completa)
```

---

## ⏱️ Estimativa de Tempo

| Fase | Tempo Estimado |
|------|----------------|
| Fase 1 - Infraestrutura | 1 hora |
| Fase 2 - Traduções pt-BR | 2 horas |
| Fase 3 - Componentes Alta | 3 horas |
| Fase 4 - Componentes Média | 2 horas |
| Fase 5 - Componentes Baixa | 1 hora |
| Fase 6 - Traduções en-US/es-ES | 4 horas |
| Fase 7 - Validação | 2 horas |
| **Total** | **~15 horas** |

---

## ✅ Critérios de Conclusão

- [ ] Zero strings hardcoded em componentes React
- [ ] 100% das traduções em pt-BR completas
- [ ] 100% das traduções em en-US completas  
- [ ] 100% das traduções em es-ES completas
- [ ] Tipagem TypeScript funcionando
- [ ] Testes manuais em todos os idiomas passando
- [ ] Arquivo i18n.ts antigo removido

---

> **🚀 Aguardando sua confirmação para iniciar a implementação!**
> 
> Posso começar pela Fase 1 (Infraestrutura) assim que você confirmar.
