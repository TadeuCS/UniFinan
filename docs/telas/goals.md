# `/goals` — Sonhos & Metas

Arquivo: `src/pages/goals/ui/Goals.tsx` · Acesso: privada. Criar meta só para `user.role === 'ADMIN'`; aportar para qualquer um. Tem header e nav inferior.

## Objetivo

Cadastrar objetivos financeiros, acompanhar o progresso e registrar aportes.

## Elementos

1. Título "Sonhos & Metas" + botão **"Novo Sonho"** (só admin).
2. **Estado vazio** (`:138-146`): `EmptyState` com ícone `flag`, "Nenhum sonho registrado", "Que tal planejar sua próxima viagem ou a casa própria?" e botão "Criar Primeiro Objetivo" (admin).
3. **Cards de meta**, um por meta:
   - ícone, nome, "Alvo: <deadline>", % (limitado a 100);
   - "Guardado: R$ x" / "Meta: R$ y" e barra de progresso;
   - selo "Meta: R$ m / mês" e botão **"Investir"** (abre o modal de aporte).
4. **"Dica da IA"** (só com ao menos 1 meta, `:203-215`).
5. **Modal "Novo Sonho"**:

| Campo | Tipo | Obrigatório |
|---|---|---|
| Qual é o objetivo? | carrossel de 15 ícones | padrão `flight` |
| Nome da Meta | texto | sim |
| Quanto custa esse sonho? | `number` | sim |
| Quanto guardar por mês? | `number` | sim |
| Data Limite (Deadline) | `date` | sim |

   Simulação ao vivo: "Guardando R$ m, você realiza seu sonho em N meses (aprox. mês/ano)", com N = ⌈alvo/mensal⌉ (`:56-69`). Botão "Criar Meta".
6. **Modal "Investir em "<meta>""**:
   - aviso "Dinheiro Guardado" (o valor "não aparecerá no seu saldo de transações do dia a dia");
   - Valor do Aporte (`number`, step 0,01, obrigatório) e Data do Lançamento (`date`, obrigatório);
   - Debitar de (Origem): select só com contas `CHECKING`/`CASH`, mostrando o saldo;
   - Guardar em (Destino): select com todas as contas e o rótulo "(Investimento)" ou "(Conta Comum)". Sem conta de investimento ou poupança, aparece uma dica em vermelho;
   - botão "Confirmar Investimento".

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | **Quebra a tela**: `EmptyState` é usado (`:140`) mas não está importado (`:3-6` importam só `Icon`, `Button`, `Modal`). `ReferenceError` em execução e tela branca sem error boundary (a confirmar em runtime; o build com `tsc` também deve falhar). |
| Carregando/erro | Não tratados. |
| Demo | Começa sem metas, portanto cai no caso quebrado. |

## Regras de negócio

- `addGoal`: `currentAmount = 0`; grava no Supabase (com `user_id` errado, ver README).
- `addGoalContribution` (`AppProvider.tsx:588-598`): cria uma `TRANSFER` "Investimento em Meta" a partir da conta de origem (debita o saldo e dá +10 pontos) e soma o valor em `goal.currentAmount`. **A conta destino não é creditada** (o parâmetro é ignorado).
- O progresso não considera a deadline nem o atraso.

## Dados

Lê `goals`, `accounts`, `user`. Escreve `goals`, `transactions`, `accounts.balance`, `gamification`.

## Problemas de usabilidade e bugs suspeitos

1. **Tela quebra sem metas:** falta `import { EmptyState }` (`Goals.tsx:140`). **Alta**.
2. **"Dica da IA" é texto fixo:** "se você reduzir R$ 50 em "Lazer", alcançará a meta ... 1 mês antes" (`:212`), sem nenhuma chamada de IA. Informação falsa. **Média**.
3. O aporte não credita a conta destino, apesar do aviso dizer "será transferido para sua conta de Investimento" (`:309`).
4. Sem editar ou excluir meta, sem histórico de aportes.
5. Sem validação de valores positivos nem de deadline no passado. O texto da simulação mostra o número cru ("R$ 150.5").
6. Se não houver conta `CHECKING`/`CASH`, o select de origem fica vazio, mas `sourceAccountId` recebe `accounts[0]` (`:42-43`) e o envio passa com uma origem invisível.
7. Não-admin vê "Investir", mas não "Novo Sonho": regra de permissão inconsistente.
8. Contraste: 5× `dark:text-slate-800` (p.ex. `:174`, `:233`, `:256`).
