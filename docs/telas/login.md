# `/login` — Login e convite

Arquivo: `src/pages/auth/ui/Login.tsx` · Acesso: pública (`PublicRoute`; usuário logado é redirecionado para a rota de origem ou `/`) · Dentro do `AuthLayout`.

## Objetivo

Entrar no app (Google ou link por e-mail no modo real; perfil local no demo) e aceitar convite de membro.

## Etapas (estado `stage`)

| Etapa | Conteúdo |
|---|---|
| `LANDING` | Marca "UniFinan", lema "O dinheiro da casa, num lugar só.", 3 benefícios, botão **"Continuar com Google"** (desabilitado no demo, com a nota "Login com Google indisponível no modo demonstração.") e botão **"Entrar com e-mail"** (demo: "Entrar na demonstração"). |
| `CHOOSER` (demo, com perfis salvos) | "Escolha um perfil": lista de perfis locais com botão "Remover perfil X" e "Adicionar outro perfil". |
| `EMAIL` | Campo E-mail (`autoFocus`). Demo: "Use qualquer e-mail para criar um perfil local." Real: "Enviaremos um link de acesso seguro..." (botão "Enviar link"). |
| `NAME` (demo, e-mail novo) | "Como devemos chamar você?" e botão "Entrar". |
| `INVITE` | Tela "Convite da família" (ver abaixo). |
| `LOADING` | Spinner "Entrando..." (também enquanto `isAuthLoading`). |

## Fluxos

- **Demo**: e-mail → (perfil salvo? entra) senão nome → `login('DEMO', user)` após 600 ms; perfis em `localStorage['finance_saved_profiles']`; navega para `/`. O novo perfil nasce `role: ADMIN`.
- **Real, Google**: `supabase.auth.signInWithOAuth({ provider: 'google', redirectTo: origin })`.
- **Real, e-mail**: `supabase.auth.signInWithOtp` (magic link) e `alert('Link mágico enviado para seu email!')`; erros também por `alert`.
- **Convite** (`/login?invite=<token>`): qualquer link com `?invite=` abre a etapa `INVITE`. O token é procurado em `familyMembers` (`status PENDING`):
  - não encontrado ou já usado: **"Link inválido."** (ícone `link_off`, "Este convite não existe neste aparelho ou já foi usado.") + "Voltar ao início";
  - válido: mostra o convidado, pede **"Confirme seu e-mail"** (deve ser igual ao do convite) e "Entrar na família";
  - expirado (5 minutos): exige o **código de segurança de 6 dígitos** se o admin gerou um; sem código, "Convite expirado. Peça um novo link...".
  Ativar chama `activateMember` e entra no app como esse membro.

## Estados

Erros inline: "Este convite pertence a <e-mail>. Use o e-mail correto.", "Código de segurança incorreto.".

## Dados

Lê `familyMembers`, `isAuthLoading`, `isDemoMode`. Escreve: `login`, `activateMember`, `localStorage['finance_saved_profiles']`. Com `VITE_SKIP_LOGIN=true` o app autentica `MOCK_USER` a cada carga e `/login` redireciona para `/`.

## Cobertura e2e

`auth.spec.ts`: com SKIP_LOGIN `/login` redireciona, sair leva ao login, rotas privadas redirecionam, fluxo demo e-mail → nome → app, sair não apaga os dados, convite válido (sem reload, via troca de hash) não mostra "Link inválido", token desconhecido mostra "Link inválido", F5 mantém a rota. **Sem e2e**: login real (Supabase, Google, magic link) e carga fria de `/#/login?invite=` (SKIP_LOGIN autentica no reload).

## Problemas conhecidos

- **Convite só no `localStorage` do administrador**: o `familyMembers` do modo real é só o usuário logado; o link só funciona no navegador onde foi gerado (README, R3).
- Modo real sem cobertura e2e.
