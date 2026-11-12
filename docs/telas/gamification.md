# `/gamification` — Conquistas do Casal

Arquivo: `src/pages/gamification/ui/Gamification.tsx` · Acesso: privada · Tem header e nav inferior ("Jogar"). Na sidebar aparece como "Financial Bonding".

## Objetivo

Motivar o casal com nível, pontos, sequência de dias, economia do mês, recompensa sugerida por IA e conquistas.

## Elementos (ordem)

1. Título "Conquistas do Casal" + "Economizar juntos é mais divertido!".
2. **Card de nível**:
   - medalha, "Nível {gamification.level}" e "{totalPoints} Pontos Totais";
   - barra de progresso (`totalPoints % 1000 / 10` %) e "Faltam N pontos para o próximo nível".
3. Dois mini-cards:
   - **Dias Seguidos** (`currentStreak`);
   - **Economia Mês**: receitas − despesas `COMPLETED` do mês corrente, inclusive em contas não líquidas e excluindo `TRANSFER` (`:27-36`). Fica vermelho se negativo.
4. **"Recompensa da Semana"** (card roxo):
   - mostra `suggestedReward` ou o texto-convite;
   - botão "Sugerir Recompensa" → `getGamificationAdvice` (Gemini) → grava `suggestedReward`. Vira "Analisando Finanças..." durante a chamada.
5. **Conquistas**: lista de 3 itens fixos ("Primeiro Passo", "Economista Jr", "Mestre do Orçamento"), esmaecidos quando bloqueados.

## Estados

| Estado | Comportamento |
|---|---|
| Vazio | Nível 1, 0 pontos, 0 dias, R$ 0, conquistas bloqueadas. |
| Carregando IA | Botão desabilitado. |
| Erro IA | Texto "Não foi possível conectar ao consultor financeiro." gravado como recompensa (`geminiService.ts:31`). |

## Regras de negócio

- Pontos: +10 por qualquer `addTransaction` (`AppProvider.tsx:516`), inclusive fatura automática, pagamento de fatura, aporte e importação.
- `level`, `currentStreak` e `achievements` **nunca são alterados** por nenhum código.
- Nível do header ≠ nível desta tela (header usa `user.points`).

## Dados

Lê `gamification`, `transactions`, todo o contexto (enviado ao Gemini). Escreve `gamification.suggestedReward`.

## Problemas de usabilidade e bugs suspeitos

1. **Nível, sequência e conquistas são estáticos:** o card sempre mostra "Nível 1" mesmo com 5.000 pontos, enquanto a barra reinicia a cada 1.000. **Média**.
2. Pontos premiam qualquer lançamento, inclusive despesas e lançamentos automáticos (exploração trivial).
3. O erro da IA vira "recompensa" persistida.
4. Gemini usa `VITE_API_KEY` (não documentada); com a chave do `.env.example`, a chamada sempre falha.
5. O contexto inteiro (`useApp()`) é passado para a IA (`:15`), mas o prompt só usa parte dele. Não há aviso de envio de dados financeiros a terceiros.
6. Texto fixo "do Casal" e em português; a sidebar o chama de "Financial Bonding".
