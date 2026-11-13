# `/members` — Membros

Arquivo: `src/pages/settings/ui/MembersView.tsx` · Acesso: privada; ações só `role=ADMIN` · Sem header nem nav inferior (usa `PageHeader`). Entrada: sidebar "Membros".

## Objetivo

Listar quem participa da família e (admin) convidar, ver o convite e remover membros.

## Elementos (ordem)

1. `PageHeader` "Membros" e texto "Quem participa vê as mesmas contas, cartões e metas.".
2. Aviso (se não admin): "Você é um membro visualizador. Apenas administradores podem gerenciar convites e membros.".
3. Lista: iniciais, nome, selos "Você" e "Convite pendente", e-mail · papel (Administrador / Membro). Admin vê: botão "Ver convite de X" (membros pendentes) e "Remover X" (qualquer um, exceto ele mesmo).
4. (Admin) botão **"Convidar"**.

### Modal "Convidar membro"
Nome, E-mail e **Papel** (Membro: "Lança e edita transações." / Admin: "Também gerencia membros e convites."). "Gerar convite" cria o membro `PENDING` com `inviteToken` (válido por **5 minutos**) e permissões padrão `canManageTransactions` e `canViewReports` = `true`.

### Modal "Convite de acesso"
Nome e e-mail, contagem regressiva do link ("O link vale por mais m:ss" ou "Link expirado. Gere um novo."), código de segurança (se gerado), e botões: **Copiar link** (`#/login?invite=<token>`), **Enviar no WhatsApp** (abre `wa.me` com a mensagem), **Gerar novo link** (renova o token e apaga o código) e **Gerar código de 6 dígitos**.

### Modal "Remover membro?"
"<nome> perde o acesso às contas, cartões e metas compartilhados." Cancelar / Remover.

## Estados

Demo: usuário "Arthur (Admin)" e o parceiro "Sam (Membro)". Modo real: só o usuário logado.

## Dados

Lê `user`, `familyMembers`. Escreve (só estado local): `addMember`, `removeMember`, `refreshMemberInvite`, `generateMemberAccessCode`. **Não há tabela de membros no Supabase.**

## Permissões

Não há UI para editar permissões de um membro; `canViewReports` não é verificado em nenhuma tela; `canManageTransactions` só oculta o FAB, os Quick Actions e o botão "Nova transação" do header.

## Cobertura e2e

`management.spec.ts` (Membros): carrega com o usuário atual e convidar membro (abre diálogo, valida, adiciona). O fluxo de aceite está em `auth.spec.ts`.

## Problemas conhecidos

- Convites e membros só existem no estado local; no modo real somem ao recarregar e só valem no navegador do admin (README, R3).
- Permissões sem UI e `canViewReports` sem efeito (README, R10).
