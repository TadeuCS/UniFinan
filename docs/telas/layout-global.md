# Elementos globais (layout privado e de autenticação)

Arquivos: `src/app/layouts/BaseLayout.tsx` (`PrivateLayout`), `src/app/layouts/AuthLayout.tsx`, `src/shared/ui/Sidebar.tsx`, `src/shared/ui/ThemeToggle.tsx`, `src/shared/hooks/useTheme.ts`, `src/shared/ui/Modal.tsx`, `src/shared/lib/i18n.ts`.

## AuthLayout (rota `/login`)

Fundo `slate-50` com duas manchas desfocadas decorativas; conteúdo centralizado com largura máxima `max-w-md` (`AuthLayout.tsx:6-13`). Sem header, sem navegação.

## PrivateLayout (todas as rotas privadas)

Estrutura (`BaseLayout.tsx:30-131`):

1. **Sidebar desktop** (`md+`): coluna fixa de 288px (`w-72`) com `SidebarContent variant="desktop"`.
2. **Drawer mobile**: `Sidebar` com backdrop; aberto pelo botão ☰ do header.
3. **Header**: só aparece em `/`, `/transactions`, `/goals`, `/gamification` (`:15-18`).
4. **Conteúdo**: `<main>` com rolagem; largura `max-w-md` no mobile e `max-w-7xl` no desktop (`:78-83`).
5. **Navegação inferior**: só no mobile e só nas 4 rotas-aba, oculta com o drawer aberto (`:19`).

### Header

Ordem dos elementos (esquerda para direita):

| Elemento | Comportamento |
|---|---|
| Botão ☰ (só mobile) | Abre o drawer (`:50`). |
| Título "UniFinan" | Texto fixo. |
| Botão olho (ocultar saldo) | Alterna `settings.isBalanceHidden` (`:56-58`). **Nenhuma tela lê esse valor para mascarar valores** (busca no código: só o próprio ícone e Configurações). O botão só troca o ícone. |
| Sino | Link para `/notifications`; ponto vermelho se houver notificação não lida (`:59-64`). |
| `ThemeToggle` | Ver abaixo. |
| Nome + "Nível N" + avatar (só desktop) | Nível = `floor(user.points/1000)+1` (`:69`). `user.points` nunca é incrementado, então mostra sempre "Nível 1". Não bate com o nível da tela de gamificação. Avatar sem `alt` (`:71`). |

### Navegação inferior (mobile)

Grade de 5 colunas (`:22-28`, `:86-127`): **Início** (`/`, ícone `dashboard`), **Extrato** (`/transactions`, `receipt_long`), **FAB "+"** (`/new-transaction`; oculto se `user.permissions.canManageTransactions === false`), **Sonhos** (`/goals`, `flag`), **Jogar** (`/gamification`, `trophy`). Item ativo: ícone preenchido, rótulo em negrito e ponto indicador.

Problemas:
- Rótulos fixos em português, sem i18n (`:23-27`).
- Se o FAB for ocultado, sobram 4 itens numa grade de 5 colunas (`:88`), deslocando o layout.
- ~~FAB `bg-primary-600` sem CSS~~ **Corrigido no PR #1** (B18): os tokens `primary-*` agora existem em `@theme` (`src/index.css`).

### Sidebar / drawer (`Sidebar.tsx`)

- **Cabeçalho de perfil**: avatar 64px, nome e e-mail. Fundo `emerald-600` no mobile e `slate-900` no desktop (`:72`).
- **Seções** (rótulos via i18n, `:91-121`):
  - Principal: Visão Geral (`/`), Extrato Completo (`/transactions`).
  - Gerenciamento: Membros da Família, Contas Bancárias, Cartões de Crédito, Categorias, Sonhos & Objetivos, Orçamentos.
  - Análise: Relatórios, "Financial Bonding" (gamificação; mesmo texto em inglês nos 3 idiomas, `i18n.ts:40`).
  - Sistema: Configurações e "Indicar para Amigo". Este último chama `navigator.share` ou, sem suporte, copia `https://unifinan.app` e mostra `alert` (`:20-39`).
- **Rodapé**: "Sair da Conta" chama `logout` (`:125-130`), **sem confirmação**.
- O prop `comingSoon` ("Em breve") existe, mas nenhum item o usa.
- O drawer fecha ao clicar num item ou no backdrop. Não fecha com Esc e não prende o foco.

## ThemeToggle (header) × Tema Escuro (Configurações)

Há **dois estados de tema independentes**:

| Controle | Estado | Efeito |
|---|---|---|
| `ThemeToggle` no header | `useTheme` local + `localStorage['theme']`; valor inicial vem do SO (`useTheme.ts:4-8`) | Adiciona ou remove `.dark` em `<html>` (`:10-18`). |
| Switch "Tema Escuro" em `/settings` | `settings.theme` no `AppProvider` | Efeito em `AppProvider.tsx:221-243` adiciona ou remove `.dark` em `<html>` e `<body>`. |

Consequências:
- Os dois controles se sobrescrevem e cada ícone mostra o próprio estado, que pode divergir.
- O `useTheme` é instanciado a cada montagem do header. Ao trocar de rota, o header desmonta e remonta; o hook relê `localStorage['theme']` e reaplica, desfazendo o tema escolhido em Configurações (a confirmar em execução).
- ~~As classes `dark:` seguiam o SO~~ **Corrigido no PR #1** (`@custom-variant dark` em `src/index.css:4`): alternar `.dark` agora muda o tema de verdade. **Ainda aberto (B17):** os dois estados de tema concorrentes descritos acima.
- `AppProvider.tsx:225-242` tem vários `console.log` de depuração do tema.

## Ocultar saldo

Ver header: o valor `isBalanceHidden` é persistido e alternável (header e `/settings`), mas **nenhum valor monetário é mascarado** em nenhuma tela.

## Idioma

- `i18next` com detector (`localStorage['i18nextLng']`, depois navegador) e fallback `pt-BR` (`src/shared/lib/i18n.ts:218-230`). Idiomas: `pt-BR`, `en-US`, `es-ES`.
- Trocar o idioma: botões em `/settings` → `setLanguage` → efeito chama `i18n.changeLanguage` (`AppProvider.tsx:246-250`).
- Cobertura baixa. Só usam `t()` a sidebar, partes de `/transactions`, títulos de `/settings` e os nomes dos cards de layout. Dashboard, formulários, metas, gamificação, login, relatórios, nav inferior e modais têm texto fixo em português. Datas e moeda usam `pt-BR` fixo.
- `src/lib/i18n.ts` é uma cópia quase idêntica de `src/shared/lib/i18n.ts`, não importada (código morto).

## Modal genérico (`Modal.tsx`)

Overlay `fixed inset-0 z-50`, cartão `max-w-sm` com título e botão X; conteúdo com `max-h-[80vh]` e rolagem. Fecha pelo X ou pelo backdrop. **PR #1 adicionou** `role="dialog"`, `aria-modal`, `aria-label={title}` (`:23`) e `aria-label="Fechar"` no X (`:28`), e removeu o `dark:text-slate-800`. Ainda abertos: fechar com Esc e foco preso (o código atual não tem handler de teclado).

## Modal "Organizar Dashboard"

Existe em dois lugares com código duplicado: `Dashboard.tsx:154-198` (botão `tune` ao lado do seletor de mês) e `ManagementViews.tsx:929-971` (Configurações > "Personalizar Home").

- Lista os cards na ordem de `settings.dashboardLayout`; cada linha mostra o ícone `drag_indicator`, o nome e as setas ↑/↓ (desabilitadas nos extremos).
- Reordena por *drag and drop* HTML5 (não funciona em toque) ou pelas setas. Cada movimento salva na hora (`updateDashboardLayout`). Não há cancelar: "Concluir"/"Confirmar" só fecha.
- **Não permite mostrar ou ocultar cards.** O layout padrão (`constants.ts:74`) não inclui `GAMIFICATION`, então o widget de gamificação nunca aparece para usuários novos e não há como adicioná-lo.
- O nome do card `EXPENSES_CHART` usa `t('sidebar.extract')` = "Extrato Completo" (`Dashboard.tsx:41`), mas o card é um gráfico de despesas.
- No modo real, o layout fica só em `localStorage['finance_app_prefs']` e não é relido na inicialização (a carga real não lê `finance_app_prefs`, `AppProvider.tsx:136-160`). Volta ao padrão a cada recarga (a confirmar).

## Persistência e sessão (efeitos globais)

- Demo: qualquer mudança de estado grava o estado inteiro em `localStorage` (`AppProvider.tsx:211-218`).
- **Logout no demo** faz `setState(EMPTY_STATE)` (`:411-414`), que é gravado no `localStorage`. Isso **apaga todas as contas, transações, metas e cartões do demo**, sem aviso.
- Fechamento automático de fatura roda sempre que muda a lista de cartões ou a quantidade de transações (`:253-330`). Ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md).
- `notificationService.init()` (OneSignal) e `belvoService` **nunca são chamados** em nenhuma tela.
