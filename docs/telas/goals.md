# `/goals` — Metas

Arquivo: `src/pages/goals/ui/Goals.tsx` · Acesso: privada; criar, editar e excluir só `role=ADMIN` · Com header ("Metas") e nav inferior (mobile).

## Objetivo

Acompanhar metas de economia (viagem, reserva, carro), calcular em quantos meses chegam lá e guardar dinheiro nelas (aporte).

## Elementos (ordem)

1. Título "Metas" e, para admin com metas, botão **"Nova meta"**.
2. Resumo "Guardado em N meta(s)" + soma dos `currentAmount`.
3. Um card por meta: ícone, nome, "Prazo: <data>", percentual, (admin) botões "Editar meta X" e "Excluir meta X", barra de progresso (`progressbar`), "R$ atual de R$ alvo", "R$ mensal/mês" e botão **"Guardar dinheiro"**.

### Modal "Nova meta" / "Editar meta"
Ícone (15 opções), Nome, Valor alvo (R$), "Quanto guardar por mês (R$)", Prazo. **Simulação ao vivo** (`role=status`): "Guardando R$ x por mês, você chega lá em N meses (aprox. <mês ano>)." (considera o já guardado na edição). Erros: "Preencha o nome e o prazo da meta.", "O valor alvo e o valor mensal precisam ser maiores que zero.", "O prazo não pode estar no passado." (só na criação).

### Modal "Excluir meta"
"Os aportes já feitos continuam registrados como transferências entre suas contas; o dinheiro não é devolvido." Cancelar / "Excluir meta".

### Modal "Guardar em "<meta>""
Aviso "O valor sai da conta de origem e vai para a conta de destino. Entra no progresso da meta, mas não conta como despesa.". Campos: Valor do aporte, Data, **Debitar de** (contas corrente e dinheiro, com saldo) e **Guardar em** (todas as contas; padrão: 1ª poupança/investimento). Sem conta de origem: alerta "Nenhuma conta corrente ou dinheiro para debitar..." e botão desabilitado. Sem conta de poupança/investimento: dica para criar uma. Botão "Confirmar aporte".

## Estados

| Estado | Comportamento |
|---|---|
| Sem metas | `EmptyState` "Crie sua primeira meta" + "Criar meta" (admin) ou "Peça a um administrador da conta para criar a primeira." (membro). |
| Membro (`MEMBER`) | Vê as metas e pode guardar dinheiro; não cria, edita nem exclui. |
| Valores ocultos | Valores mascarados (a simulação usa `forceShow`). |

## Regras de negócio

- `currentAmount` só muda por aporte (editar a meta não altera o valor guardado; `updateGoal` edita nome, alvo, mensal, prazo e ícone).
- Aporte (`addGoalContribution`): cria `TRANSFER` efetivada (`categoryId 'inv'`, `goalId`, descrição "Investimento em Meta") que **debita a origem e credita o destino** (se destino = origem, não há movimento entre contas) e soma na meta. Não é despesa (transferência). Dá +10 pontos.
- Excluir ou editar a transação do aporte devolve ou ajusta o valor da meta (`goalDeltas`). Excluir a conta de um aporte também devolve o valor à meta.
- Excluir a meta não apaga os aportes.
- O progresso é limitado a 100% na barra.

## Dados

Lê `goals`, `accounts`, `user.role`. Escreve: `addGoal`, `updateGoal`, `removeGoal`, `addGoalContribution` (no modo real, grava a meta e a transação no Supabase).

## Cobertura e2e

`goals.spec.ts`: estado vazio sem quebrar, criar a primeira meta, validação e Esc no diálogo, renderização com meta existente, aporte (debita origem, credita destino, atualiza progresso), sem conta de investimento/poupança orienta o usuário.

## Problemas conhecidos

Nenhum conhecido nesta tela. Editar e excluir meta não têm teste e2e dedicado.
