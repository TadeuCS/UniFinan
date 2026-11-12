# `/members` — Membros da Família

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`MembersView`, `:51-269`) · Acesso: privada; todas as ações só para `user.role === 'ADMIN'`. Sem header nem nav inferior; entrada só pela sidebar.

## Objetivo

Convidar o parceiro ou outros membros, acompanhar convites pendentes e remover membros.

## Elementos

1. Cabeçalho: ← Voltar (`navigate(-1)`), "Membros da Família" e **"+ Convidar"** (admin).
2. Aviso amarelo para não-admin: "Você é um membro visualizador. Apenas Administradores podem gerenciar permissões e cadastros.".
3. **Lista de membros** (cards):
   - avatar (borda âmbar e ampulheta se pendente), nome, selos "Você" e "Pendente", e-mail, selo de papel "Administrador" ou "Membro";
   - lixeira (admin, exceto a si mesmo) → `window.confirm` → `removeMember`;
   - pendente com `accessCode`: faixa "Cód. Segurança: 123456";
   - card pendente clicável (admin) abre o modal **"Acesso do Membro"**.
4. **Modal "Convidar Membro"**: Nome (texto, obrigatório), Email (`email`, obrigatório), Switch "Administrador/Membro", botão **"Salvar e Gerar Link"**.
5. **Modal "Acesso do Membro"**: nome, mais três ações:
   - **"Enviar no WhatsApp"**: abre `wa.me` com `<origin><path>#/login?invite=<token>` e "(Válido por 5 minutos)";
   - **"Gerar Novo Link"**: novo token, mais 5 min, limpa o código;
   - **"Gerar Código de 6 Dígitos"**.

## Regras de negócio (`AppProvider.tsx:468-500`)

- Novo membro: `status: 'PENDING'`, `inviteToken` (8 caracteres hex do UUID), expira em **5 minutos**, permissões sempre `canManageTransactions: true, canViewReports: true`.
- O código de 6 dígitos (`Math.random`) libera convite expirado na tela de login.
- Ativação ocorre no `/login` (`activateMember`).

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Nunca vazio (o próprio usuário aparece). |
| Demo | `MOCK_USER` "Arthur (Admin)" e `MOCK_PARTNER` "Sam (Membro)" (ativo, sem `status`). |
| Modo real | Só o usuário logado; membros adicionados existem apenas em memória e somem ao recarregar (o estado real não é persistido em `localStorage`). |

## Dados

Lê e escreve `familyMembers` e `user`. Nenhum serviço de backend.

## Problemas de usabilidade e bugs suspeitos

1. **Convite não funciona de verdade:** o token vive só no navegador do admin, então o convidado em outro aparelho recebe "link inválido" (que nem chega a aparecer, ver [login.md](login.md)). No modo real, nada é persistido. **Alta**.
2. Validade de 5 minutos é curta demais para um convite por WhatsApp.
3. O código de 6 dígitos usa `Math.random` e fica visível no card. O token tem só 32 bits. Isso é segurança apenas simulada.
4. Não há edição de papel ou permissões de membro existente (`updateMember` existe, mas não é usado aqui). As permissões não podem ser escolhidas no convite.
5. Depois de criar o convite, o modal fecha sem mostrar ou copiar o link; é preciso clicar no card pendente.
6. Membro ativo (não pendente) não é clicável; não há detalhes.
7. Avatares dependem do serviço externo `ui-avatars.com`.
8. Selos e card sem estilos escuros (`bg-amber-100`, `bg-purple-100`, aviso `bg-yellow-50`).
