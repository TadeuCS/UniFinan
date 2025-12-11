import { GoogleGenAI } from '@google/genai'
import { AppState } from '../types'

export const getGamificationAdvice = async (state: AppState): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: (import.meta as any).env.VITE_GEMINI_API_KEY })

    // Prepare a summary of the financial situation for the AI
    const totalSavings = state.accounts.reduce(
      (acc, a) => (a.type === 'INVESTMENT' ? acc + a.balance : acc),
      0
    )
    const goalsProgress = state.goals
      .map((g) => `${g.name}: ${Math.round((g.currentAmount / g.targetAmount) * 100)}%`)
      .join(', ')
    const userNames = `${state.user?.name || 'Usuário'} e ${state.partner?.name}`

    const prompt = `
      Atue como um consultor financeiro divertido e motivador para um casal (${userNames}).
      Dados:
      - Economias Totais: R$ ${totalSavings.toFixed(2)}
      - Progresso Metas: ${goalsProgress}
      - Pontuação no App: ${state.gamification.totalPoints} pontos.
      
      Tarefa:
      Analise o progresso e sugira uma PEQUENA recompensa (mimo) para o casal aproveitar hoje/fim de semana, 
      que não comprometa o orçamento mas sirva de incentivo.
      Exemplos: Pedir uma pizza, ir ao cinema, fazer um piquenique, comprar um vinho barato.
      
      Responda em 1 parágrafo curto, animado e direto, sugerindo a recompensa específica. Use emojis.
    `

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    })

    return response.text || 'Continue economizando para desbloquear recompensas!'
  } catch (error) {
    console.error('Gemini API Error:', error)
    return 'Não foi possível conectar ao consultor financeiro virtual no momento.'
  }
}
