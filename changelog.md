# Changelog - Família Finanças

Este arquivo mantém um registro vivo de todas as alterações, funcionalidades e melhorias implementadas no projeto.

## [Unreleased / Em Desenvolvimento]
### Planejado
- Integração com Supabase (Auth e Database).
- Sincronização via Open Finance.
- Modo Dark Theme completo.

## [1.1.8-beta] - 2024-05-23
### Melhorias de UI/UX
- **Navegação Contextual**:
  - A barra de navegação inferior agora é **ocultada automaticamente** quando o Menu Lateral (Sidebar) é aberto, limpando a interface.
  - A barra inferior agora só aparece nas telas principais (`Início`, `Extrato`, `Sonhos`, `Jogar`). Em telas de formulário (`Novo`), configurações ou detalhes, ela é ocultada para dar foco à tarefa atual.

## [1.1.7-beta] - 2024-05-23
### Melhorias de UI/UX
- **Nova Barra de Navegação**:
  - Layout otimizado com Grid System para alinhamento perfeito.
  - Efeito "Glassmorphism" (Fundo desfocado) na barra inferior e no cabeçalho.
  - Botão de "Adicionar" (FAB) integrado de forma mais orgânica e moderna.
  - Animações sutis de clique e seleção nos ícones.

## [1.1.6-beta] - 2024-05-23
### Restaurado - Funcionalidades de Sistema
- **Indicar App**: Restaurado o botão de compartilhamento no Menu Lateral (Sidebar).
  - Permite enviar o link de acesso para amigos via WhatsApp, Telegram, etc., utilizando a API nativa do dispositivo.

## [1.1.5-beta] - 2024-05-23
### Adicionado - Filtros Avançados
- **Extrato Detalhado**: Adicionada funcionalidade de filtragem na tela de Transações.
- **Múltiplos Critérios**:
  - Filtro por Período (Data Inicial e Final).
  - Busca por Descrição.
  - Filtro por Status (Conciliado/Pendente).
  - Filtro por Categoria e Conta Bancária.
  - Filtro por Faixa de Valor (Mínimo e Máximo).

## [1.1.4-beta] - 2024-05-23
### Adicionado - Investimentos em Metas
- **Aporte Manual em Metas**: Agora é possível realizar aportes financeiros diretamente nos cartões de Sonhos/Metas.
- **Transferência Inteligente**: O aporte cria automaticamente uma transação de transferência da conta corrente para uma conta de investimento, garantindo a segregação do dinheiro.
- **Saldo Protegido**: O Dashboard foi atualizado para distinguir "Saldo Disponível" (Liquidez diária) de "Patrimônio Total" (Incluindo investimentos). Dinheiro alocado em metas não aparece mais como disponível para gastos diários.

## [1.1.3-beta] - 2024-05-23
### Adicionado - Funcionalidades de Metas & Orçamento
- **Cadastro de Sonhos**: Implementada funcionalidade completa para criar metas financeiras.
  - Seleção criativa de ícones.
  - Simulador em tempo real: Calcula automaticamente a data de previsão com base na contribuição mensal.
- **Orçamentos por Categoria**:
  - Usuários podem definir limites de gastos (budgets) para categorias de despesas.
  - Visualização de progresso do orçamento na Dashboard com barras coloridas (Verde/Amarelo/Vermelho).
- **Gestão de Categorias**: Agora é possível criar, editar e definir tipos (Receita/Despesa) e ícones para categorias.

## [1.1.2-beta] - 2024-05-23
### Melhorias - Navegação e Gestão
- **Menu Lateral Expandido**: O Sidebar foi transformado em um centro de navegação completo com seções organizadas (Principal, Gerenciamento, Análise, Sistema).
- **Novas Telas de Gestão**:
  - **Membros**: Visualização do casal e link de convite.
  - **Contas & Cartões**: Listas dedicadas para facilitar a gestão (CRUD).
  - **Categorias**: Visualização de todas as categorias de Receita e Despesa.
  - **Orçamentos & Relatórios**: Telas placeholder preparadas para implementação futura.
  - **Configurações**: Acesso rápido a logout e preferências (Modo escuro em breve).
- **Roteamento**: Adicionadas rotas `/members`, `/accounts`, `/cards`, `/categories`, `/budgets`, `/reports`, `/settings`.

## [1.1.1-beta] - 2024-05-23
### Melhorias - Arquitetura & UX
- **Roteamento Modular**: Reestruturação do `App.tsx` utilizando `Outlet` para separar layouts Públicos (Login) e Privados (Dashboard).
- **Simulação de Auth**: O botão de login agora exibe estado de carregamento e delay artificial para melhorar a percepção de segurança e fluxo.
- **Refatoração**: Extração do componente `TransactionsList` e criação de `AuthLayout`.
- **Proteção de Rotas**: `ProtectedRoute` agora envolve todo o `PrivateLayout`, impedindo que a Sidebar ou menus apareçam brevemente antes do redirecionamento.

## [1.1.0-beta] - 2024-05-23
### Adicionado - Autenticação & Social
- **Tela de Login**: Nova interface obrigatória para usuários não autenticados.
- **Google Sign-In**: Simulação do fluxo de entrada com Google.
- **Menu Lateral (Sidebar)**:
  - Menu estilo "sanduíche" com acesso rápido.
  - Perfil do usuário (Avatar e Email).
  - Funcionalidade "Convidar Membro" (gera link temporário).
  - Funcionalidade "Indicar App" (compartilha link do app).
  - Logout.
- **Estado Inicial Vazio**: Usuários novos começam sem dados mockados.

## [1.0.0-alpha] - 2024-05-22
### Adicionado - Core & Arquitetura
- Configuração inicial do projeto com React 19, TypeScript e Vite.
- Configuração do Tailwind CSS e Google Fonts (Roboto).
- Implementação do `AppContext` (Pattern Store) para gerenciamento de estado global.
- Definição de Tipos e Interfaces (Transaction, Account, CreditCard, Goal, User).
- Criação de componentes de UI base (Button, Icon, Modal, Layout).
- Configuração de Rotas com `react-router-dom`.

### Adicionado - Funcionalidades Financeiras
- **Dashboard**:
  - Visualização de saldo total (apenas contas reais).
  - Gráfico de "Proteção de Saldo" (Projeção para meses futuros).
  - Gráfico de Pizza para despesas por categoria.
  - Carrossel de Cartões de Crédito.
- **Transações**:
  - CRUD completo de Transações (Receitas, Despesas, Transferências).
  - Suporte a transações recorrentes e parceladas.
  - Edição de transações existentes via Extrato.
- **Contas Bancárias**:
  - Cadastro e edição de contas (Corrente, Poupança, Investimento, Carteira).
  - Mapeamento visual de bancos populares (Nubank, Itaú, Santander, etc).
- **Cartões de Crédito**:
  - Gestão de cartões com cor, limite, dia de fechamento e vencimento.
  - Cálculo automático de fatura atual baseado em lançamentos.
  - Barra de progresso de uso do limite.
  - **Novo**: Funcionalidade de "Pagar Fatura" que baixa o saldo da conta e zera a fatura.
  - **Novo**: Barra de ações fixa para edição e pagamento em telas mobile.
- **Metas & Sonhos**:
  - Cadastro de objetivos financeiros com barra de progresso visual.
  - Cálculo de contribuição mensal necessária.

### Adicionado - Gamificação & IA
- **Financial Bonding**:
  - Sistema de Pontuação (XP) por ações positivas (registrar gasto, economizar).
  - Cálculo de "Streak" (Dias seguidos usando o app).
  - Níveis de usuário e Barra de XP.
  - Sistema de Conquistas (Achievements).
- **IA (Gemini)**:
  - Integração com Google Gemini API.
  - Funcionalidade "Sugerir Recompensa": Analisa saldo/metas e sugere um "mimo" para o casal.

### Melhorias de UI/UX
- Animações de entrada (`animate-fade-in`, `animate-scale-in`).
- Feedback visual em formulários.
- Ícones Material Symbols Rounded.
