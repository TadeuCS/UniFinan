# Bugs encontrados pela suíte e2e em modo real

Atualizado: 2026-12-01. Ambiente: Supabase local (`supabase/config.toml`, project_id `unifinan`), `npm run test:e2e:real`.
Cada bug tem um teste marcado com `test.fail()` e o comentário `// BUG-R<n>`: a suíte fica verde enquanto o bug existe e o
teste passa a falhar ("Expected to fail, but passed") quando o fix entrar. Nesse momento, remova o `test.fail()`.
Todos foram reproduzidos de forma determinística (o teste roda nos projetos mobile e desktop, 2 execuções seguidas).

| Bug | Severidade | Título | Issue |
|---|---|---|---|
| BUG-R1 | alta | Compras feitas no dia do fechamento ficam fora de qualquer fatura | #19 |
| BUG-R2 | alta | Migrações não concedem acesso às tabelas: banco novo nega tudo ao app | #20 |
| BUG-R3 | alta | Excluir conta não apaga os lançamentos no banco; eles voltam após F5 | #21 |
| BUG-R4 | média | Editar categoria padrão parece salvar, mas a alteração some após F5 | #24 |
| BUG-R5 | crítica | Falha ao gravar a transação deixa o saldo debitado sem lançamento | #18 |
| BUG-R6 | alta | Falhas de gravação no banco são silenciosas | #22 |
| BUG-R7 | alta | Duas sessões abertas: a segunda sobrescreve o saldo gravado pela primeira | #23 |

### BUG-R1: Compras feitas no dia do fechamento ficam fora de qualquer fatura
- Issue: #19
- Severidade: alta
- Tela/rota: `/cards` (Fatura atual), `/edit-credit-card/:id` (Fatura), fechamento automático
- Passos: cartão com fechamento dia 10 e vencimento dia 20; no dia 10, lançar duas compras no cartão (R$ 100 e R$ 200) com data de hoje; F5.
- Esperado: as duas compras entram em uma fatura (a que fecha hoje ou a seguinte); fatura atual + faturas fechadas = R$ 300.
- Obtido: a 1ª compra dispara o fechamento automático e gera "Fatura" de R$ 100; a "Fatura atual" fica R$ 0,00. A 2ª compra (R$ 200) não entra em nenhuma fatura: a fatura fechada já existe e não é atualizada, e a fatura aberta começa depois do fim do dia de fechamento. Na suíte demo o mesmo erro derruba `e2e/credit-cards.spec.ts:81` e `e2e/transaction-form.spec.ts:198` sempre que o teste roda no dia 1 (fechamento padrão do formulário).
- Evidência: teste `e2e-real/credit-cards.spec.ts:124` (relógio fixo em 10/11/2026): `fatura atual 0 + faturas fechadas 100`, esperado 300.
- Causa provável: `src/shared/utils/dateUtils.ts:24` (`currentDay < closingDay`: no próprio dia do fechamento o ciclo aberto já é o seguinte) e `src/shared/lib/finance.ts:162-179` (`computeInvoiceBills` considera o ciclo fechado no início do dia de fechamento e, se a fatura já existe, nunca a atualiza).
- Branch sugerida: `hotfix/fatura-dia-fechamento`

### BUG-R2: Migrações não concedem acesso às tabelas: banco novo nega tudo ao app
- Issue: #20
- Severidade: alta
- Tela/rota: todas (modo real)
- Passos: `supabase start` (ou `db reset`, ou projeto novo) aplicando `supabase/migrations`; entrar no app e criar uma conta; F5.
- Esperado: o app lê e grava as tabelas do próprio usuário (RLS já restringe as linhas).
- Obtido: toda requisição ao PostgREST volta 42501 `permission denied for table accounts` (também para `service_role`). As tabelas foram criadas sem `GRANT` e a CLI recente não expõe mais as tabelas de `public` por padrão. O app engole o erro (ver BUG-R6): a tela mostra a conta criada e ela some no F5. O projeto remoto atual provavelmente funciona porque foi criado com os grants antigos por padrão; qualquer ambiente novo (dev, CI, staging) quebra.
- Evidência: teste `e2e-real/infra.spec.ts:10` (verifica GRANT para `authenticated` em todas as `create table`); 1ª execução da suíte antes do `global-setup` aplicar os grants: `db.rows(accounts): permission denied for table accounts`. O `e2e-real/global-setup.ts` aplica os grants só no banco local de teste para conseguir validar o resto.
- Causa provável: `supabase/migrations/20261116000000_base_schema.sql:6-103` (nenhum `grant select, insert, update, delete on ... to authenticated`).
- Branch sugerida: `hotfix/migracao-grants`

### BUG-R3: Excluir conta não apaga os lançamentos no banco; eles voltam após F5
- Issue: #21
- Severidade: alta
- Tela/rota: `/edit-account/:id` > Editar > Excluir conta
- Passos: criar contas "Fica" e "Some"; lançar despesa de R$ 80 em "Some"; excluir "Some"; F5; abrir o extrato.
- Esperado: a conta e os lançamentos dela somem (regra da funcionalidade 21: "Excluir apaga os lançamentos"), também após F5.
- Obtido: logo após excluir o extrato está certo, mas depois do F5 a despesa de R$ 80 volta ao extrato (e aos totais de saídas, orçamento e relatórios), apontando para uma conta que não existe mais. No banco a linha continua em `transactions`.
- Evidência: teste `e2e-real/accounts.spec.ts:39`: após F5, `getByRole('button', { name: /Gasto da conta excluida/ })` tem 1 item (esperado 0).
- Causa provável: `src/app/providers/AppProvider.tsx:674-685` (`removeAccount` remove os lançamentos só da memória via `purgeAccount` e grava só `deleteAccount`); `src/shared/api/databaseService.ts:192-195` apaga só a conta; `transactions.account_id` não tem FK com `on delete cascade`.
- Branch sugerida: `hotfix/excluir-conta-lancamentos`

### BUG-R4: Editar categoria padrão parece salvar, mas a alteração some após F5
- Issue: #24
- Severidade: média
- Tela/rota: `/categories` > "Editar categoria Lazer"
- Passos: renomear a categoria padrão "Lazer" para "Diversão"; salvar (a lista mostra o novo nome); F5.
- Esperado: ou a edição persiste, ou a tela não oferece editar categoria padrão (como já faz com excluir, que mostra o cadeado).
- Obtido: volta a "Lazer" sem nenhum aviso. O `UPDATE ... where id = 'c4'` falha (id não é uuid e as categorias padrão não existem no banco) e o erro só vai para o console.
- Evidência: teste `e2e-real/categories.spec.ts:64`: após F5 "Diversao Real" não existe.
- Causa provável: `src/pages/settings/ui/CategoriesView.tsx:128` (botão Editar também para `isBuiltIn`); `src/app/providers/AppProvider.tsx:704-707` e `src/shared/api/databaseService.ts:274-283` (atualiza id fixo `c1..c6`).
- Branch sugerida: `hotfix/categoria-padrao-edicao`

### BUG-R5: Falha ao gravar a transação deixa o saldo debitado sem lançamento
- Issue: #18
- Severidade: crítica
- Tela/rota: `/new-transaction` (qualquer gravação de transação)
- Passos: conta com R$ 1.000; o banco recusa o `POST /rest/v1/transactions` (500, simulado com `page.route`); lançar despesa de R$ 100; F5.
- Esperado: nada muda (saldo R$ 1.000, sem lançamento) ou a operação inteira é gravada.
- Obtido: o saldo da conta fica R$ 900 no banco e na tela, sem nenhum lançamento que explique a diferença. O app grava o saldo da conta (`PATCH accounts`) e a transação em chamadas separadas, sem transação nem compensação.
- Evidência: teste `e2e-real/robustness.spec.ts:17`: `expect(balance).toBe(1000)`, recebido 900, com 0 transações no banco.
- Causa provável: `src/app/providers/AppProvider.tsx:491-503` (`insertTransactions` dispara `createTransaction` e `persistAccountDiff` em paralelo, sem esperar nem desfazer) e `src/shared/api/databaseService.ts:118-143`. Fix sugerido: saldo derivado no banco (trigger/RPC atômica) em vez de gravado pelo cliente.
- Branch sugerida: `hotfix/gravacao-atomica-saldo`

### BUG-R6: Falhas de gravação no banco são silenciosas
- Issue: #22
- Severidade: alta
- Tela/rota: todas as gravações do modo real
- Passos: o banco recusa a gravação (500); lançar uma despesa.
- Esperado: aviso claro ("Não foi possível salvar, tente novamente") e o estado da tela não pode afirmar o que não foi gravado.
- Obtido: a tela volta ao dashboard como se tivesse salvo; o lançamento aparece até o F5, quando some. Nenhum alerta, toast ou status. O mesmo vale para contas, cartões, metas e categorias (BUG-R2 e BUG-R4 são exemplos reais disso).
- Evidência: teste `e2e-real/robustness.spec.ts:36`: nenhum `alert`/`status` com "erro/falha/não foi possível" em 5 s.
- Causa provável: `src/shared/api/databaseService.ts:142, 160, 165, 179, 189, 194, 210, 222, 238, 250, 255, 271, 282` (`if (error) console.error(...)` sem propagar) e chamadas sem `await` em `src/app/providers/AppProvider.tsx:499-502, 547-552, 577-582, 655, 660, 665, 671, 690`.
- Branch sugerida: `hotfix/erros-de-gravacao-visiveis`

### BUG-R7: Duas sessões abertas: a segunda sobrescreve o saldo gravado pela primeira
- Issue: #23
- Severidade: alta
- Tela/rota: `/new-transaction` com o app aberto em dois dispositivos/abas (celular + computador, casal na mesma conta)
- Passos: conta com R$ 1.000 aberta nas sessões A e B; em A lançar despesa de R$ 100; em B (sem recarregar) lançar despesa de R$ 50; F5.
- Esperado: saldo R$ 850 (as duas despesas).
- Obtido: saldo R$ 950. As duas transações estão no banco, mas o saldo gravado por B (1.000 − 50, calculado com o estado antigo) sobrescreve o de A. O saldo fica errado para sempre, sem aviso.
- Evidência: teste `e2e-real/robustness.spec.ts:49`: `/accounts` mostra "R$ 950,00", esperado "850,00".
- Causa provável: `src/app/providers/AppProvider.tsx:307-313` (`persistAccountDiff` grava o saldo absoluto calculado no navegador) e `src/shared/api/databaseService.ts:182-190`. Fix sugerido: saldo calculado no banco (incremento atômico ou view/trigger a partir das transações).
- Branch sugerida: `hotfix/saldo-concorrente`

## Observações (não são bugs reproduzidos como falha)
- No modo real, categorias padrão (`c1..c6`) não aceitam limite de orçamento ("Categoria padrão" em `/budgets`): decisão de produto vigente, mas o usuário não consegue orçar Alimentação/Moradia como em Mobills/Organizze.
- Dev server (StrictMode) busca os dados 2x por carga (`GET /transactions` = 2); sem efeito visível. Dashboard pronto em ~1,0–1,5 s com 120 lançamentos (limite do teste: 3 s).
- O link mágico redireciona para `site_url` (5199) porque a porta 5299 só entra em `additional_redirect_urls` após reiniciar o stack; o teste segue o redirect no Node e abre o destino na porta de teste.
