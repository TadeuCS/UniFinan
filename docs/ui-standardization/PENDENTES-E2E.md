# Pendências para a suíte e2e (PR #9): concluídas

O PR #9 (e2e) foi integrado ao `main` depois do PR #10. Todos os itens abaixo foram resolvidos no `main` (`c28c08f`):

- [x] `test.fixme` de BUG-03 reativado: rota inexistente mostra "Página não encontrada" (`navigation.spec.ts`).
- [x] `test.fixme` de BUG-25 reativado: os dados do demo sobrevivem ao F5 no dev server com StrictMode.
- [x] Totais: `/accounts` mostra "Patrimônio total em contas" (apoio "Inclui poupança e investimentos") e o Início mostra "Disponível hoje" com o hint "Não inclui poupança nem investimentos"; os valores não mudaram (1.500 vs 1.000).
- [x] Qualquer teste com "Saldo total em contas" passa a usar "Patrimônio total em contas".

Pendências restantes de e2e (baixas) estão em `docs/telas/README.md`, seção "Riscos e pendências" (R11).
