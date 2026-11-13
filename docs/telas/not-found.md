# `*` — Página não encontrada

Arquivo: `src/pages/not-found/ui/NotFound.tsx` · Rota: `<Route path="*">` dentro do layout privado (`src/app/App.tsx`) · Acesso: privada (sem login, `ProtectedRoute` redireciona para `/login` antes). Sem header nem nav inferior (a rota não é uma das 4 abas); a sidebar desktop continua visível.

## Objetivo

Dar uma saída a quem abre um link quebrado ou digitado errado. Antes do PR #10 (BUG-03) a tela ficava totalmente em branco.

## Elementos

- `EmptyState` grande com ícone `search_off`, título **"Página não encontrada"** e texto "O endereço que você abriu não existe ou foi movido. Volte ao início para continuar."
- Botão **"Voltar ao início"** (ícone `home`): `navigate('/', { replace: true })`.

## Estados

Estático; sem dados lidos ou escritos.

## Regras

- Qualquer hash desconhecido casa a rota `*` (por exemplo `/#/rota-que-nao-existe`, e as antigas `/#/add-account`, `/#/add-card`, `/#/edit-card/:id`).
- O botão usa `replace`, então o voltar do navegador não retorna à URL inválida.

## Cobertura e2e

`navigation.spec.ts` "rota desconhecida nao deixa a tela em branco" (afirma o título "Página não encontrada").

## Problemas conhecidos

Nenhum conhecido.
