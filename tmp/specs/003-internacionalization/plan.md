# 📋 Plano de Internacionalização (i18n) - UniFinan

## 🎯 Objetivo

Implementar uma internacionalização completa e estruturada do aplicativo UniFinan, removendo todos os textos fixos (*hardcoded*) e organizando os arquivos de tradução de forma modular e escalável.

---

## 📊 Análise do Estado Atual

### ✅ O que já existe

1. **Infraestrutura básica configurada:**
   - `i18next` e `react-i18next` instalados e configurados
   - `I18nextProvider` integrado no `main.tsx`
   - Detecção automática de idioma via `i18next-browser-languagedetector`
   - Suporte a 3 idiomas: `pt-BR`, `en-US`, `es-ES`

2. **Traduções parciais implementadas:**
   - `sidebar.*` - Menu lateral (completo)
   - `settings.*` - Tela de configurações (parcial)
   - `transactions.*` - Lista de transações (parcial)
   - `common.*` - Textos genéricos (básico)

3. **Componentes já utilizando i18n:**
   - `Sidebar.tsx` - Usa `useTranslation()` e `t()`
   - `TransactionsList.tsx` - Usa parcialmente
   - `Dashboard.tsx` - Importa mas não usa completamente

### ❌ Problemas Identificados

#### 1. **Textos Hardcoded por Tela/Componente**

| Arquivo | Textos Hardcoded | Criticidade |
|---------|------------------|-------------|
| `Login.tsx` | ~30 strings | 🔴 Alta |
| `Goals.tsx` | ~25 strings | 🔴 Alta |
| `AccountForm.tsx` | ~20 strings | 🔴 Alta |
| `CreditCardForm.tsx` | ~20 strings | 🔴 Alta |
| `TransactionForm.tsx` | ~25 strings | 🔴 Alta |
| `ManagementViews.tsx` | ~40 strings | 🔴 Alta |
| `Gamification.tsx` | ~20 strings | 🟡 Média |
| `InvoiceImport.tsx` | ~10 strings | 🟡 Média |
| `DashboardWidgets.tsx` | ~15 strings | 🟡 Média |
| `BalanceCard.tsx` | ~8 strings | 🟡 Média |
| `QuickActions.tsx` | ~4 strings | 🟢 Baixa |
| `BaseLayout.tsx` | ~6 strings | 🟢 Baixa |

#### 2. **Estrutura do i18n.ts Monolítica**
- Todas as traduções em um único arquivo (200+ linhas)
- Difícil manutenção e escalabilidade
- Não segue padrão de separação por feature/domínio

#### 3. **Inconsistência de Uso**
- Alguns componentes usam `t()`, outros têm strings literais
- Falta padronização de nomenclatura das chaves

---

## 🏗️ Nova Arquitetura Proposta

### Estrutura de Diretórios

```
src/
└── shared/
    └── lib/
        └── i18n/
            ├── index.ts                    # Configuração principal e exports
            ├── config.ts                   # Configurações do i18next
            │
            ├── locales/
            │   ├── pt-BR/
            │   │   ├── index.ts            # Barrel export para pt-BR
            │   │   ├── common.json         # Textos comuns (botões, labels)
            │   │   ├── auth.json           # Tela de login/cadastro
            │   │   ├── dashboard.json      # Dashboard e widgets
            │   │   ├── transactions.json   # Transações e extrato
            │   │   ├── accounts.json       # Contas bancárias
            │   │   ├── credit-cards.json   # Cartões de crédito
            │   │   ├── goals.json          # Sonhos e metas
            │   │   ├── gamification.json   # Gamificação
            │   │   ├── settings.json       # Configurações
            │   │   ├── members.json        # Membros da família
            │   │   ├── categories.json     # Categorias
            │   │   ├── budgets.json        # Orçamentos
            │   │   ├── sidebar.json        # Menu lateral
            │   │   └── validation.json     # Mensagens de erro/validação
            │   │
            │   ├── en-US/
            │   │   ├── index.ts
            │   │   ├── common.json
            │   │   ├── auth.json
            │   │   └── ... (mesma estrutura)
            │   │
            │   └── es-ES/
            │       ├── index.ts
            │       ├── common.json
            │       ├── auth.json
            │       └── ... (mesma estrutura)
            │
            └── types.ts                    # Tipos TypeScript para chaves i18n
```

### Convenção de Nomenclatura das Chaves

```json
{
  "namespace": {
    "section": {
      "action": "Texto traduzido"
    }
  }
}
```

**Exemplos:**
- `auth.login.title` → "Entrar na sua conta"
- `transactions.form.amount` → "Valor da Transação"
- `common.buttons.save` → "Salvar"
- `validation.required` → "Campo obrigatório"

---

## 📁 Especificação dos Arquivos JSON

### `common.json` - Textos Comuns
```json
{
  "buttons": {
    "add": "Adicionar",
    "cancel": "Cancelar",
    "save": "Salvar",
    "edit": "Editar",
    "delete": "Excluir",
    "back": "Voltar",
    "confirm": "Confirmar",
    "filter": "Filtrar",
    "clear": "Limpar",
    "apply": "Aplicar",
    "close": "Fechar",
    "next": "Próximo",
    "previous": "Anterior",
    "finish": "Concluir",
    "submit": "Enviar"
  },
  "labels": {
    "search": "Buscar...",
    "loading": "Carregando...",
    "available": "Disponível",
    "balance": "Saldo",
    "name": "Nome",
    "email": "Email",
    "date": "Data",
    "value": "Valor",
    "description": "Descrição",
    "status": "Status",
    "category": "Categoria",
    "account": "Conta",
    "all": "Todos",
    "none": "Nenhum"
  },
  "status": {
    "pending": "Pendente",
    "completed": "Concluído",
    "active": "Ativo",
    "inactive": "Inativo",
    "expired": "Expirado"
  },
  "time": {
    "today": "Hoje",
    "yesterday": "Ontem",
    "thisWeek": "Esta semana",
    "thisMonth": "Este mês",
    "from": "De",
    "to": "Até"
  },
  "currency": {
    "symbol": "R$",
    "code": "BRL"
  }
}
```

### `auth.json` - Autenticação
```json
{
  "login": {
    "title": "Bem-vindo ao UniFinan",
    "subtitle": "Gerencie as finanças da família",
    "googleButton": "Entrar com Google",
    "emailOption": "Ou entrar com email",
    "emailPlaceholder": "Digite seu email",
    "enterFamily": "Entrar na Família",
    "loading": "Carregando...",
    "secureEnvironment": "Ambiente Seguro",
    "demoMode": "Modo Demonstração"
  },
  "invite": {
    "title": "Convite Recebido",
    "expired": "Link expirado",
    "invalid": "Convite inválido",
    "enterCode": "Digite o código de segurança",
    "wrongEmail": "Este convite pertence ao email {{email}}. Por favor, faça login com a conta correta."
  },
  "profile": {
    "nameQuestion": "Como devemos chamar você no aplicativo?",
    "namePlaceholder": "Seu nome ou apelido"
  },
  "chooser": {
    "savedAccounts": "Contas salvas",
    "useAnother": "Usar outra conta",
    "anotherAccount": "Tentar outra conta"
  }
}
```

### `dashboard.json` - Dashboard
```json
{
  "title": "Visão Geral",
  "balance": {
    "projected": "Saldo Projetado",
    "current": "Saldo Atual",
    "availableToday": "Disponível hoje",
    "income": "Entradas",
    "expense": "Saídas",
    "result": "Resultado",
    "pending": "pendente"
  },
  "widgets": {
    "accounts": "Contas",
    "viewAll": "Ver Todas",
    "cards": "Cartões",
    "newCard": "+ Novo",
    "openInvoice": "Fatura Aberta",
    "closesOn": "Fecha",
    "monthlyGoals": "Metas do Mês",
    "manage": "Gerenciar"
  },
  "quickActions": {
    "expense": "Despesa",
    "income": "Receita",
    "scan": "Scan",
    "invoicePdf": "Fatura PDF"
  },
  "customize": {
    "title": "Personalizar Dashboard",
    "finish": "Concluir"
  }
}
```

### `transactions.json` - Transações
```json
{
  "title": "Extrato Completo",
  "types": {
    "income": "Receita",
    "expense": "Despesa",
    "transfer": "Transferência"
  },
  "status": {
    "pending": "Pendente",
    "completed": "Conciliado",
    "scheduled": "Agendado"
  },
  "form": {
    "title": "Nova Transação",
    "editTitle": "Editar Transação",
    "amount": "Valor da Transação",
    "description": "Descrição",
    "descriptionPlaceholder": {
      "expense": "Ex: Mercado, Uber...",
      "income": "Ex: Salário, Venda..."
    },
    "category": "Categoria",
    "date": "Data",
    "accountCard": "Conta / Cartão",
    "effectuated": "Efetivado",
    "pendingScheduled": "Pendente (Agendado)",
    "confirmIncome": "Confirmar Receita",
    "confirmExpense": "Confirmar Despesa"
  },
  "recurrence": {
    "title": "Recorrência",
    "installment": "Parcelado",
    "recurring": "Fixo Mensal",
    "frequency": "Frequência",
    "occurrences": "Parcelas",
    "monthly": "Mensal",
    "weekly": "Semanal",
    "daily": "Diário"
  },
  "filters": {
    "title": "Filtros",
    "dateRange": "Período",
    "valueRange": "Faixa de Valor",
    "min": "Mín",
    "max": "Máx",
    "allAccounts": "Todas as Contas"
  },
  "empty": {
    "title": "Nenhuma transação encontrada",
    "search": "Busca"
  },
  "import": {
    "title": "Importar Fatura",
    "selectPdf": "Selecione o PDF da sua fatura.",
    "selectFile": "Selecionar Arquivo",
    "confirmTransaction": "Confirmar transação"
  },
  "scan": {
    "error": "Não foi possível ler a nota."
  }
}
```

### `accounts.json` - Contas Bancárias
```json
{
  "title": "Minhas Contas",
  "newAccount": "+ Nova Conta",
  "form": {
    "title": "Nova Conta",
    "editTitle": "Editar Conta",
    "selectBank": "Selecione o Banco",
    "customName": "Nome Personalizado",
    "customNamePlaceholder": "Ex: Nubank Salário, Itaú Poupança...",
    "initialBalance": "Saldo Inicial",
    "accountType": "Tipo de Conta",
    "save": "Cadastrar Conta",
    "saveChanges": "Salvar Alterações",
    "delete": "Excluir Conta",
    "deleteConfirm": "Tem certeza que deseja excluir esta conta? \n\nAtenção: Todas as transações vinculadas a ela também serão apagadas permanentemente."
  },
  "types": {
    "checking": "Conta Corrente",
    "savings": "Poupança",
    "investment": "Investimento",
    "cash": "Dinheiro"
  },
  "preview": {
    "availableBalance": "Saldo Disponível",
    "deposit": "Depositar",
    "transfer": "Transferir"
  },
  "widget": {
    "other": "Outra"
  }
}
```

### `credit-cards.json` - Cartões de Crédito
```json
{
  "title": "Cartões de Crédito",
  "newCard": "+ Novo Cartão",
  "form": {
    "title": "Novo Cartão",
    "editTitle": "Editar Cartão",
    "name": "Nome do Cartão",
    "namePlaceholder": "Ex: Nubank, Inter...",
    "limit": "Limite",
    "closingDay": "Dia de Fechamento",
    "dueDay": "Dia de Vencimento",
    "color": "Cor do Cartão",
    "linkedAccount": "Conta Vinculada",
    "save": "Salvar"
  },
  "colors": {
    "nubankPurple": "Roxo Nubank",
    "itauOrange": "Laranja Itaú",
    "santanderRed": "Vermelho Santander",
    "blackPremium": "Preto Black",
    "caixaBlue": "Azul Caixa",
    "bradescoPink": "Rosa Bradesco",
    "c6Gray": "Cinza C6",
    "interGreen": "Verde Inter"
  },
  "invoice": {
    "current": "Fatura Atual",
    "open": "Fatura Aberta",
    "closed": "Fatura Fechada",
    "pay": "Pagar Fatura",
    "paymentTitle": "Pagamento de Fatura",
    "paymentAmount": "Valor do Pagamento",
    "paymentDate": "Data do Pagamento",
    "sourceAccount": "Conta de Origem",
    "confirmPayment": "Confirmar Pagamento"
  },
  "transactions": {
    "title": "Lançamentos",
    "edit": "Editar Lançamento",
    "empty": "Nenhum lançamento nesta fatura"
  }
}
```

### `goals.json` - Sonhos e Metas
```json
{
  "title": "Sonhos & Metas",
  "newGoal": "Novo Sonho",
  "form": {
    "title": "Criar Novo Sonho",
    "whatGoal": "Qual é o objetivo?",
    "goalName": "Dê um nome ao sonho",
    "goalNamePlaceholder": "Ex: Viagem pra Europa",
    "targetAmount": "Quanto precisa?",
    "monthlyContribution": "Quanto guardar por mês?",
    "deadline": "Até quando?",
    "simulation": "Simulação",
    "simulationResult": "Guardando {{amount}} por mês, você atinge sua meta em {{date}}!"
  },
  "contribution": {
    "title": "Investir no Sonho",
    "amount": "Valor do Investimento",
    "date": "Data",
    "sourceAccount": "Debitar de (Origem)",
    "targetAccount": "Creditar em (Destino)",
    "confirm": "Confirmar Investimento",
    "recommendation": "Recomendado: Crie uma conta do tipo \"Investimento\" ou \"Poupança\" no menu Contas para separar seu dinheiro."
  },
  "empty": {
    "title": "Nenhum sonho registrado",
    "description": "Que tal planejar sua próxima viagem ou a casa própria?",
    "action": "Criar Primeiro Sonho"
  },
  "card": {
    "saved": "Guardado",
    "of": "de",
    "progress": "{{percentage}}% concluído",
    "invest": "Investir"
  }
}
```

### `gamification.json` - Gamificação
```json
{
  "title": "Conquistas do Casal",
  "subtitle": "Economizar juntos é mais divertido!",
  "level": {
    "title": "Nível {{level}}",
    "totalPoints": "{{points}} Pontos Totais",
    "pointsToNext": "Faltam {{points}} pontos para o próximo nível"
  },
  "streak": {
    "consecutiveDays": "Dias Seguidos",
    "monthlySavings": "Economia Mês"
  },
  "reward": {
    "title": "Recompensa da Semana",
    "defaultMessage": "Clique abaixo para analisar seu desempenho e receber uma sugestão de prêmio!",
    "suggestButton": "Sugerir Recompensa",
    "analyzing": "Analisando Finanças..."
  },
  "achievements": {
    "title": "Conquistas"
  }
}
```

### `settings.json` - Configurações
```json
{
  "title": "Configurações",
  "appearance": {
    "title": "Aparência",
    "theme": "Tema Escuro",
    "hideBalance": "Ocultar Saldos",
    "language": "Idioma do App"
  },
  "notifications": {
    "title": "Notificações",
    "smart": "Notificações Inteligentes"
  },
  "security": {
    "title": "Segurança",
    "biometrics": "Biometria"
  },
  "integrations": {
    "title": "Integrações",
    "openFinance": "Open Finance",
    "importPdf": "Importar Fatura PDF"
  },
  "customization": {
    "title": "Personalização",
    "customizeHome": "Personalizar Home"
  },
  "languages": {
    "pt-BR": "Português (Brasil)",
    "en-US": "English (US)",
    "es-ES": "Español"
  }
}
```

### `members.json` - Membros da Família
```json
{
  "title": "Membros da Família",
  "invite": "+ Convidar",
  "roles": {
    "admin": "Administrador",
    "member": "Membro",
    "you": "Você"
  },
  "status": {
    "pending": "Pendente",
    "active": "Ativo"
  },
  "permissions": {
    "viewerNote": "Você é um membro visualizador. Apenas Administradores podem gerenciar permissões e cadastros.",
    "securityCode": "Cód. Segurança"
  },
  "modal": {
    "inviteTitle": "Convidar Membro",
    "accessTitle": "Acesso do Membro",
    "saveAndGenerate": "Salvar e Gerar Link",
    "shareWhatsApp": "Enviar no WhatsApp",
    "generateNewLink": "Gerar Novo Link",
    "generateCode": "Gerar Código de 6 Dígitos"
  },
  "confirm": {
    "remove": "Tem certeza que deseja remover este membro da família?"
  },
  "share": {
    "message": "Olá {{name}}, aqui está seu link de acesso ao UniFinan: {{url}} \n\n(Válido por 5 minutos)",
    "copied": "Link copiado para a área de transferência!",
    "appDescription": "Organize as finanças da sua família com este app incrível!"
  }
}
```

### `categories.json` - Categorias
```json
{
  "title": "Categorias",
  "newCategory": "+ Nova",
  "types": {
    "expenses": "Despesas",
    "income": "Receitas"
  },
  "form": {
    "title": "Nova Categoria",
    "editTitle": "Editar Categoria",
    "name": "Nome"
  }
}
```

### `budgets.json` - Orçamentos
```json
{
  "title": "Orçamentos Mensais",
  "monthlyLimit": "Limite Mensal",
  "spent": "gasto",
  "of": "de",
  "unlimited": "Sem limite"
}
```

### `sidebar.json` - Menu Lateral
```json
{
  "sections": {
    "main": "Principal",
    "management": "Gerenciamento",
    "analysis": "Análise",
    "system": "Sistema"
  },
  "items": {
    "dashboard": "Visão Geral",
    "transactions": "Extrato Completo",
    "members": "Membros da Família",
    "accounts": "Contas Bancárias",
    "cards": "Cartões de Crédito",
    "categories": "Categorias",
    "goals": "Sonhos & Objetivos",
    "budgets": "Orçamentos",
    "reports": "Relatórios",
    "gamification": "Financial Bonding",
    "settings": "Configurações",
    "invite": "Indicar para Amigo",
    "logout": "Sair da Conta"
  },
  "badges": {
    "comingSoon": "Em breve"
  }
}
```

### `validation.json` - Validações
```json
{
  "required": "Campo obrigatório",
  "invalidEmail": "Email inválido",
  "minLength": "Mínimo de {{min}} caracteres",
  "maxLength": "Máximo de {{max}} caracteres",
  "minValue": "Valor mínimo: {{min}}",
  "maxValue": "Valor máximo: {{max}}",
  "invalidDate": "Data inválida",
  "generic": {
    "error": "Ocorreu um erro",
    "tryAgain": "Tente novamente",
    "success": "Sucesso!"
  }
}
```

---

## 🔧 Implementação Técnica

### 1. Configuração Principal (`src/shared/lib/i18n/config.ts`)

```typescript
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import all locale resources
import ptBR from './locales/pt-BR';
import enUS from './locales/en-US';
import esES from './locales/es-ES';

export const defaultNS = 'common';
export const resources = {
  'pt-BR': ptBR,
  'en-US': enUS,
  'es-ES': esES,
} as const;

i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'pt-BR',
    defaultNS,
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
  });

export default i18next;
```

### 2. Barrel Export por Idioma (`src/shared/lib/i18n/locales/pt-BR/index.ts`)

```typescript
import common from './common.json';
import auth from './auth.json';
import dashboard from './dashboard.json';
import transactions from './transactions.json';
import accounts from './accounts.json';
import creditCards from './credit-cards.json';
import goals from './goals.json';
import gamification from './gamification.json';
import settings from './settings.json';
import members from './members.json';
import categories from './categories.json';
import budgets from './budgets.json';
import sidebar from './sidebar.json';
import validation from './validation.json';

export default {
  common,
  auth,
  dashboard,
  transactions,
  accounts,
  creditCards,
  goals,
  gamification,
  settings,
  members,
  categories,
  budgets,
  sidebar,
  validation,
};
```

### 3. Tipagem TypeScript (`src/shared/lib/i18n/types.ts`)

```typescript
import { resources, defaultNS } from './config';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: typeof resources['pt-BR'];
  }
}
```

---

## 📈 Métricas de Sucesso

| Métrica | Antes | Depois |
|---------|-------|--------|
| Strings hardcoded | ~200 | 0 |
| Cobertura i18n | ~30% | 100% |
| Idiomas suportados | 3 (parcial) | 3 (completo) |
| Arquivos de tradução | 1 (monolítico) | 14 por idioma |
| Tempo de tradução nova | Alto | Baixo (modular) |

---

## ⚠️ Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Quebra de UI por textos longos | Média | Médio | Testar todos idiomas, usar truncate |
| Contexto perdido nas traduções | Baixa | Alto | Usar comments nos JSONs, documentar |
| Performance com muitos arquivos | Baixa | Baixo | Lazy loading se necessário |
| Inconsistência entre idiomas | Média | Médio | Checklist de revisão, CI/CD |

---

## 📅 Cronograma Estimado

| Fase | Descrição | Tempo Estimado |
|------|-----------|----------------|
| 1 | Criar estrutura de diretórios e arquivos base | 1h |
| 2 | Migrar traduções existentes para nova estrutura | 1h |
| 3 | Criar JSONs pt-BR completos | 2h |
| 4 | Atualizar componentes de alta criticidade | 3h |
| 5 | Atualizar componentes de média criticidade | 2h |
| 6 | Atualizar componentes de baixa criticidade | 1h |
| 7 | Criar traduções en-US | 2h |
| 8 | Criar traduções es-ES | 2h |
| 9 | Testes e ajustes finais | 2h |
| **Total** | | **~16h** |

---

## 📚 Referências

- [i18next Documentation](https://www.i18next.com/)
- [react-i18next Documentation](https://react.i18next.com/)
- [JSON i18n Best Practices](https://phrase.com/blog/posts/best-practices-for-json-localization/)
