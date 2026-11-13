# Pendencias para a suite e2e (PR #9, ainda fora do main)

Ao integrar o e2e, ajustar:

- Reativar o `test.fixme` de BUG-03 (rota inexistente mostra "Pagina nao encontrada"); corrigido nesta branch.
- Reativar o `test.fixme` de BUG-25 (dados do demo sobrevivem ao F5 no dev server com StrictMode); corrigido nesta branch.
- `accounts.spec.ts:161-171` (totais): em `/accounts` o rotulo agora e "Patrimonio total em contas" (apoio "Inclui poupanca e investimentos"); o Inicio mostra "Disponivel hoje" com o hint "Nao inclui poupanca nem investimentos". Os valores nao mudaram (1.500 vs 1.000); conferir o novo rotulo.
- BUG-03: o teste de rota inexistente passa a afirmar "Página não encontrada" (em vez de apenas não quebrar).
- Qualquer teste que use "Saldo total em contas" deve usar "Patrimônio total em contas".
