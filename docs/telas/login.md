# `/login` — Login e aceite de convite

Arquivo: `src/pages/auth/ui/Login.tsx` · Layout: `AuthLayout` · Acesso: pública (`PublicRoute` redireciona para `/` quem já está logado).

## Objetivo

Autenticar o usuário. Modo real: Google OAuth ou Magic Link por e-mail via Supabase. Modo demo: cria e escolhe perfis locais. Também aceita convites de membros da família (`?invite=<token>`).

## Estágios da tela (`viewStage`, `:29`)

O cartão central troca de conteúdo conforme o estágio.

### 1. LANDING (padrão)
- Ícone `savings`, título "UniFinan", subtítulo "Controle financeiro inteligente para casais que sonham juntos."
- Botão **"Entrar com Google"** (logo do Google). Modo real: `login('GOOGLE')`, que redireciona para o OAuth. Demo: vai para CHOOSER (se há perfis salvos) ou CREATE_EMAIL (`:93-101`).
- Rodapé: "Ambiente seguro simulado." (demo) ou "Login seguro via Supabase Auth." (real).
- Só no modo real: link "Ou entrar com email" → CREATE_EMAIL.

### 2. CHOOSER (só demo)
- Título "Escolha uma conta"; lista dos perfis salvos em `localStorage['finance_saved_profiles']` (avatar, nome, e-mail). Clicar entra com o perfil (`executeDemoLogin`); o X remove o perfil da lista.
- "Adicionar outra conta" → CREATE_EMAIL.

### 3. CREATE_EMAIL
- Logo do Google, título "Fazer login", subtítulo "Use sua Conta do Google" (demo) ou "Receba um link de acesso" (real).
- Campo **"Email ou telefone"**: `type="email"`, obrigatório, label flutuante. Só aceita e-mail, apesar do rótulo.
- Demo: links decorativos sem ação, "Esqueceu seu e-mail?" e "Saiba mais" (`:383-392`).
- Botões: "Voltar"/"Tentar outra conta" e **"Avançar"**.
  - Real: `login('EMAIL', {email})` → `signInWithOtp` → `alert('Link mágico enviado para seu email!')` (`AppProvider.tsx:392-401`).
  - Demo: se o e-mail já existe nos perfis salvos, entra com ele; senão vai para CREATE_NAME.

### 4. CREATE_NAME (só demo)
- "Bem-vindo(a)" + chip com o e-mail (clicar volta para CREATE_EMAIL); campo **"Seu nome completo"** (texto, obrigatório); botão "Entrar".
- Cria um `User` `ADMIN` com avatar do ui-avatars e entra.

### 5. INVITE_FLOW (convite)
- Ativado quando a URL tem `?invite=<token>` e existe membro `PENDING` com esse token em `familyMembers` (`:53-75`).
- Mostra o avatar, nome e e-mail do convidado. Se o convite expirou (5 min), aparece o campo **"Cód. 6 Dígitos"** (texto, `maxLength=6`, obrigatório).
- Campo "Confirme seu email" (obrigatório; a borda fica verde quando bate).
- Botão "Entrar na Família": valida e-mail e código e chama `activateMember`; depois entra via fluxo demo.

### 6. LOADING_AUTH / `isAuthLoading`
- Spinner com "Autenticando..." e "Verificando suas informações". No demo há um atraso artificial de 1,5 s (`:105`).

## Estados

| Estado | Comportamento |
|---|---|
| Carregando | Spinner (estágio 6). |
| Erro | Só via `alert()`: erro do Supabase (`AppProvider.tsx:405`), e-mail do convite divergente, código incorreto. |
| Vazio | — |
| Demo | `INITIAL_STATE` já tem `MOCK_USER` logado, então a tela de login só aparece após o logout. Com `VITE_SKIP_LOGIN=true` nunca aparece no recarregamento. |

## Regras de negócio

- Convite válido por 5 min (`AppProvider.tsx:470`). Depois disso exige o código de 6 dígitos gerado pelo admin em `/members`.
- O e-mail digitado precisa ser igual ao do convite (sem diferenciar maiúsculas).
- Modo real: o usuário montado sempre recebe `role: 'ADMIN'` e todas as permissões (`AppProvider.tsx:174-182`).

## Dados

Lê `familyMembers` e `isAuthLoading`; escreve `user`, `familyMembers` (`login`, `activateMember`) e `localStorage['finance_saved_profiles']`. Serviço: `supabase.auth` (`signInWithOAuth`, `signInWithOtp`).

## Problemas de usabilidade e bugs suspeitos

1. **Telas imitam a página de login do Google** (logo, "Fazer login", "Use sua Conta do Google", "Esqueceu seu e-mail?", "Email ou telefone") num fluxo que não é do Google (`:354-391`). Confunde o usuário e pode ser visto como imitação de marca. Severidade média.
2. **Convite não funciona entre dispositivos:** o token só existe no `localStorage` do admin (`familyMembers`), então o convidado em outro aparelho nunca o encontra. Também não funciona no modo real (membros não são persistidos).
3. **Link de convite inválido não mostra erro:** com token desconhecido, `inviteStatus` vira `INVALID`, mas o estágio continua `LANDING` (`:72-74`). O bloco "Link inválido." (`:223-227`) é inalcançável.
4. **Admin logado que abre o link de convite** é redirecionado para `/` pelo `PublicRoute` (`App.tsx:36-40`). O teste no mesmo navegador fica impossível sem deslogar.
5. Fluxo de convite chama `executeDemoLogin` mesmo no modo real (`:138`).
6. "Fazer login" sem cor no modo escuro (`text-slate-900` sem `dark:`, `:356`).
7. Avatar do convidado sem `alt` (`:231`).
8. Feedback só por `alert()`; sem estado de erro inline.
9. Magic Link e OAuth redirecionam para `window.location.origin`, sem o hash da rota. O deep link se perde.
