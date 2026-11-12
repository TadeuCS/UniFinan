import { GoogleGenAI } from "@google/genai";
import { AppState } from "../types";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export const getGamificationAdvice = async (state: AppState): Promise<string> => {
  try {
    const totalSavings = state.accounts.reduce((acc, a) => a.type === 'INVESTMENT' ? acc + a.balance : acc, 0);
    const goalsProgress = state.goals.map(g => `${g.name}: ${Math.round((g.currentAmount / g.targetAmount) * 100)}%`).join(', ');
    const userNames = `${state.user?.name || 'Vocês'}`;

    const prompt = `
      Atue como um consultor financeiro divertido para um casal (${userNames}).
      Dados:
      - Economias: R$ ${totalSavings.toFixed(2)}
      - Metas: ${goalsProgress}
      - Pontos: ${state.gamification.totalPoints}
      
      Sugira uma PEQUENA recompensa (mimo) barata ou gratuita para hoje. Responda em 1 parágrafo curto com emojis.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Continue economizando!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Não foi possível conectar ao consultor financeiro.";
  }
};

export const analyzeReceiptImage = async (base64Image: string): Promise<any> => {
    try {
        const prompt = `
            Analyze this receipt/image. Extract the following JSON:
            {
                "amount": number (total value),
                "date": "YYYY-MM-DD" (date of transaction, default to today if missing),
                "description": "string" (short name of merchant/items),
                "categoryGuess": "string" (guess one: Alimentação, Transporte, Lazer, Saúde, Mercado, Compras)
            }
            Return ONLY raw JSON.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
                    { text: prompt }
                ]
            }
        });

        const text = response.text || "{}";
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch (error) {
        console.error("Gemini Image Error", error);
        return null;
    }
};

export const analyzeInvoicePDF = async (pdfTextContent: string): Promise<any[]> => {
    try {
        const prompt = `
            Analyze this credit card invoice text. Extract a list of transactions in JSON format:
            [
                {
                    "date": "YYYY-MM-DD",
                    "description": "Merchant Name",
                    "amount": number (positive),
                    "categoryGuess": "string"
                }
            ]
            Return ONLY raw JSON array.
            
            Invoice Text:
            ${pdfTextContent.substring(0, 10000)}
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const text = response.text || "[]";
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch (error) {
        console.error("Gemini PDF Error", error);
        return [];
    }
}
