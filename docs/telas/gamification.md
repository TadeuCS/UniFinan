# `/gamification` — Conquistas

Arquivo: `src/pages/gamification/ui/Gamification.tsx` · Regras: `src/shared/lib/finance.ts` (`deriveGamification`, `currentStreak`, `levelFromPoints`) · Acesso: privada · Com header ("Conquistas") e nav inferior (mobile).

## Objetivo

Mostrar nível, pontos, sequência, economia do mês, recompensa sugerida por IA e conquistas.

## Elementos (ordem)

1. Título "Conquistas" + subtítulo.
2. **Nível**: "Nível N", "X pontos no total", barra de progresso (`progressbar`) e "Faltam N pontos para o nível N+1" (1000 pontos por nível).
3. Dois cards: **Sequência** ("N dias", "Dias seguidos com lançamentos") e **Economia** ("Entradas menos saídas pagas neste mês", sem centavos).
4. **Recompensa da semana**: texto sugerido (ou "Peça uma sugestão de pequeno mimo..."), nota "Gerada por IA (Gemini) a partir de um resumo...", botão "Sugerir recompensa" / "Nova sugestão" / "Analisando...". Erro (`role=alert`): "Não foi possível gerar a sugestão agora. Tente novamente mais tarde.".
5. **Lista de conquistas** ("N de 3"): ícone, nome, descrição e selo "Desbloqueada" / "Bloqueada".

## Regras de negócio (tudo **derivado** dos dados, nada gravado à mão)

- **Pontos**: +10 por operação de criação de lançamento (`addTransaction`, transferência, aporte, pagamento de fatura), contada uma vez por operação (uma série parcelada dá +10). **Ajuste de saldo (`adj`) não dá pontos.**
- **Nível** = `floor(pontos / 1000) + 1`. O header, a sidebar, o widget do dashboard e esta tela leem o mesmo `gamification.level`.
- **Sequência**: dias consecutivos (até hoje ou ontem) com ao menos um lançamento, **excluindo** faturas, pagamentos de fatura e ajustes de saldo.
- **Economia do mês**: entradas − saídas efetivadas do mês, sem transferências, faturas, pagamentos de fatura e ajustes.
- **Conquistas**: "Primeiro Passo" (existe alguma despesa que não seja fatura, pagamento ou ajuste), "Economista Jr" (entradas > 0 e economia ≥ 10% da renda do mês), "Mestre do Orçamento" (sequência ≥ 30 dias). Como são recalculadas a cada render, uma conquista pode voltar a "Bloqueada" se os dados mudarem (ex.: despesa excluída).
- A recompensa (`getGamificationAdvice`, `gemini-2.5-flash`) envia um resumo (investimentos, progresso das metas, pontos). O texto fica em `gamification.suggestedReward`. Sem chave, a chamada falha e a tela mostra o erro acima (não persiste o texto de erro).

## Estados

Sem dados: nível 1, 0 pontos, sequência "0 dias", economia R$ 0, conquistas bloqueadas.

## Dados

Lê `gamification` (derivado), `transactions`. Escreve: `setSuggestedReward`. Externo: Gemini (exige `VITE_GEMINI_API_KEY`, README R1). No modo real, a gamificação não é persistida no Supabase.

## Cobertura e2e

`gamification.spec.ts`: carrega nível, pontos, sequência e conquistas; "Sugerir recompensa" sem chave não quebra; primeira despesa soma pontos e desbloqueia "Primeiro Passo"; nível e pontos do header/sidebar batem com a tela. `accounts.spec.ts`: ajuste de saldo não gera pontos.

## Problemas conhecidos

O caminho de sucesso da recompensa por IA não é testado (depende de chave externa).
