# Elementos globais (layout, tema, modais e rede de proteção)

Arquivos: `src/app/layouts/BaseLayout.tsx` (`PrivateLayout`), `src/app/layouts/AuthLayout.tsx`, `src/app/layouts/PageFallback.tsx` (`SuspenseOutlet`), `src/app/ErrorBoundary.tsx`, `src/app/lazyWithRetry.ts`, `src/shared/ui/Sidebar.tsx`, `src/shared/ui/ThemeToggle.tsx`, `src/shared/hooks/useTheme.ts`, `src/shared/hooks/useMoney.ts`, `src/shared/ui/Modal.tsx`, `src/shared/ui/useDialog.ts`, `src/shared/lib/i18n.ts`, `src/main.tsx`.

## Cobertura e2e

`navigation.spec.ts` (menu lateral, drawer, Esc, nav inferior, alvos de toque, rota desconhecida, deep link, falha de chunk), `dashboard.spec.ts` (tema escuro, ocultar valores, menu só no mobile), `management.spec.ts` (tema e idioma em Configurações), `auth.spec.ts` (sair da conta, redirecionamentos).

## Cascas de renderização

`src/main.tsx` monta `React.StrictMode > ErrorBoundary > I18nextProvider > App`. As páginas são `lazyWithRetry`; cada layout renderiza `SuspenseOutlet`.

### AuthLayout (rota `/login`)

Fundo `slate-50`/`slate-950` com duas manchas desfocadas decorativas; conteúdo centralizado com largura máxima `max-w-md`. Sem header, sem navegação.

### PrivateLayout (todas as rotas privadas e `*`)

1. **Sidebar desktop** (`md+`): coluna fixa `w-72` com `SidebarContent variant="desktop"`.
2. **Drawer mobile**: `Sidebar` (backdrop + `Drawer`), aberto pelo avatar do header; fecha ao navegar (efeito em `location.pathname`).
3. **Header**: só em `/`, `/transactions`, `/goals`, `/gamification`.
4. **Conteúdo**: `<main>` com rolagem; `max-w-md` no mobile e `max-w-7xl` no desktop; renderiza `SuspenseOutlet`.
5. **Navegação inferior**: só no mobile, só nas 4 rotas-aba, oculta com o drawer aberto.

### Header

| Elemento | Comportamento |
|---|---|
| Avatar (só mobile) | Botão "Abrir menu" (`aria-label`); abre o drawer. |
| "Olá, <nome>" (só mobile) | Texto fixo + nome do usuário. |
| Título da aba (desktop; `sr-only` no mobile) | "Início", "Extrato", "Metas" ou "Conquistas". |
| Olho | "Ocultar valores" / "Mostrar valores" (`aria-pressed`); alterna `settings.isBalanceHidden`, que mascara **todos** os valores monetários via `useMoney()` (`R$ •••••`). |
| Sino | Link para `/notifications`; `aria-label` "Notificações, N não lidas"; selo com contador (`9+`). |
| `ThemeToggle` | Botão que alterna claro/escuro (ver Tema). |
| "Nova transação" (só desktop, só com permissão) | Link para `/new-transaction`. |

### Navegação inferior (mobile)

Grade de N colunas (`repeat(N, 1fr)`, N = itens visíveis): **Início** (`/`), **Extrato** (`/transactions`), **FAB "Nova transação"** (`/new-transaction`; oculto se `user.permissions.canManageTransactions === false`, e a grade reflui para 4 colunas), **Metas** (`/goals`), **Conquistas** (`/gamification`). `<nav aria-label="Navegação principal">`; item ativo com ícone preenchido, texto 12 px e cor `primary`.

### Sidebar / drawer (`Sidebar.tsx`)

- **Perfil**: avatar, nome, e-mail; botão "Fechar menu" (só no drawer). Cartão "Nível N · X pontos" com barra de progresso (`role="progressbar"`, 1000 pontos por nível) que leva a `/gamification`; lê `gamification.level` e `gamification.totalPoints`.
- **Seções** (texto fixo em português, sem i18n): Principal (Início, Extrato, Notificações com contador de não lidas), Gerenciar (Contas, Cartões, Categorias, Membros), Análise (Orçamentos, Metas, Relatórios, Conquistas), Sistema (Importar fatura, Configurações).
- **Convidar amigos**: `navigator.share` com `https://unifinan.app`; sem suporte, copia o link e mostra "Link copiado." (`role="status"`). Cancelar o compartilhamento nativo (`AbortError`) não é erro; outra falha mostra "Não foi possível compartilhar.".
- **Sair da conta**: abre o `Modal` "Sair da conta?" (Cancelar / Sair). `logout()` no demo só zera `user` (dados ficam); no modo real chama `supabase.auth.signOut()` e limpa os dados em memória, mantendo as preferências.
- O drawer é `role="dialog"` `aria-modal` `aria-label="Menu"` com `useDialog`: Esc fecha, o foco fica preso e volta ao botão que abriu.

## Tema

Fonte única: `settings.theme` (`light` | `dark` | `system`; padrão `light`; formato legado `'LIGHT'/'DARK'` e a chave `localStorage['theme']` do antigo `useTheme` são migrados, `src/shared/lib/theme.ts`).

| Controle | Efeito |
|---|---|
| `ThemeToggle` (header) | `useTheme().toggleTheme()`: alterna entre claro e escuro conforme o tema **efetivo** e grava a escolha explícita. `aria-label` "Ativar tema claro/escuro". |
| Configurações > Aparência | `SegmentedControl` Claro / Escuro / Sistema (`setTheme`). |

`AppProvider` resolve `resolvedTheme` (com `matchMedia('(prefers-color-scheme: dark)')` quando `system`, acompanhando mudanças do SO) e aplica a classe `.dark` e `color-scheme` em `<html>`. `src/index.css` declara `@custom-variant dark (&:where(.dark, .dark *))`, então as classes `dark:` seguem a classe, não o SO.

## Ocultar valores

`settings.isBalanceHidden` é persistido. `useMoney()` (`src/shared/hooks/useMoney.ts`) devolve `money(v, opts)`; com a flag ligada devolve `R$ •••••` (exceto `forceShow`, usado em campos de digitação e na simulação de meta). Alternável no header, em `/accounts` (botão olho) e em Configurações (Switch "Ocultar valores").

## Idioma

- `i18next` com detector (`localStorage['i18nextLng']`, depois navegador) e fallback `pt-BR`. Idiomas: `pt-BR`, `en-US`, `es-ES`.
- Trocar o idioma: Configurações > "Privacidade e idioma" > `setLanguage`; o provider chama `i18n.changeLanguage`.
- Cobertura baixa: só `SettingsView` (títulos), o título e os filtros do Extrato e os nomes dos cards usados em Configurações usam `t()`. O restante está em português fixo.

## `Modal` (portal) e `useDialog`

`src/shared/ui/Modal.tsx`:
- Renderizado com `createPortal` em `document.body` (não fica preso a ancestrais com `transform`, como a gaveta do menu); só monta quando `isOpen`.
- `role="dialog"`, `aria-modal="true"`, `aria-label={title}`, `tabIndex={-1}`; cartão `max-w-sm` com título e botão "Fechar" 44 px; conteúdo com `max-h-[80vh]` e rolagem; clique no backdrop fecha.

`src/shared/ui/useDialog.ts` (usado por `Modal` e pela gaveta do menu):
- **Esc** chama `onClose`, só no dialog do **topo** (pilha de dialogs abertos: modal sobre gaveta).
- **Foco**: ao abrir, vai para o 1º elemento focável (ou o próprio container); **Tab/Shift+Tab** ficam presos dentro; ao fechar, o foco volta ao elemento que abriu.
- Limitações conhecidas (aberto): Shift+Tab escapa do dialog se o foco estiver no próprio container; o foco inicial no 1º focável (o botão "Fechar") pode sobrescrever o `autoFocus` de campos em modais de formulário (a confirmar em execução). Ver README, R6.

## Rede de proteção: `ErrorBoundary`, `lazyWithRetry`, `PageFallback`

- **`lazyWithRetry`** (`src/app/lazyWithRetry.ts`): `React.lazy` resiliente. Tenta `import()` de novo uma vez; se ainda falhar, **recarrega a página uma única vez** (flag `sessionStorage['chunk_reload_once']`; limpa a flag após um carregamento bem-sucedido) e, persistindo a falha, relança o erro para o `ErrorBoundary`. Todas as 18 telas de `App.tsx` usam `lazyWithRetry`. **Risco aberto**: se `sessionStorage` lançar exceção (leitura devolve `false` e gravação é ignorada) e o chunk falhar sempre, a página recarrega em loop (README, R5).
- **`PageFallback`/`SuspenseOutlet`** (`src/app/layouts/PageFallback.tsx`): `<ErrorBoundary key={pathname}><Suspense fallback={<PageFallback />}><Outlet /></Suspense></ErrorBoundary>`. O shell (sidebar, header, nav) permanece montado; só a área da página mostra o fallback. `PageFallback` (`role="status"`) só mostra o texto "Carregando…" após 200 ms (evita piscar e não depende de animação CSS). O `key={pathname}` zera o erro ao navegar.
- **`ErrorBoundary`** (`src/app/ErrorBoundary.tsx`): captura erro de render ou falha de chunk e mostra `EmptyState` `role="alert"` com "Algo deu errado ao carregar esta tela", texto "Verifique sua conexão e tente novamente..." e botão **Recarregar** (`window.location.reload()`). Há um boundary externo em `main.tsx` e um por rota em `SuspenseOutlet`. Teste: `navigation.spec.ts` "falha ao carregar o chunk de uma tela mostra o ErrorBoundary e mantem o shell".
- **Autenticação em andamento**: `ProtectedRoute` e `PublicRoute` mostram `AuthLoadingScreen` (`role="status"` "Carregando") enquanto `isAuthLoading`.

## Organizar o início

Modal "Organizar início" do dashboard (botão `tune` ao lado do seletor de mês): ver [dashboard.md](dashboard.md). Em Configurações existe um modal "Organizar dashboard" duplicado que só reordena (ver [settings.md](settings.md)).

## Persistência e sessão (efeitos globais)

- Demo: toda mudança de estado grava o estado inteiro em `localStorage['finance_app_state_v4']`, mas só depois da hidratação (`hydratedRef`; evita o StrictMode sobrescrever o estado no dev server, BUG-25).
- Real: grava só `{ settings }` em `localStorage['finance_app_prefs']`; as preferências são relidas na inicialização.
- Fechamento automático de fatura roda quando mudam os cartões ou as transações (`computeInvoiceBills`); ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md).

## Problemas conhecidos

- `useDialog`: Shift+Tab escapa do dialog com foco no container (README, R6).
- `lazyWithRetry`: possível loop de reload (README, R5).
- i18n com baixa cobertura (README, R13).
- Sem `notificationService`/`belvoService`/`openAIService`: removidos do cliente no PR #3.
