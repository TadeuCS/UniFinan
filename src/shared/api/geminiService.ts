import { GoogleGenAI } from "@google/genai";
import { AppState } from "../types";
import { parseLocalDate, toLocalISODate } from "../lib/date";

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

export const analyzeReceiptImage = async (base64Image: string, mimeType: string = 'image/jpeg'): Promise<any> => {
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
                    { inlineData: { mimeType, data: base64Image } },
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


export interface InvoicePdfItem {
    date: string;
    description: string;
    amount: number;
    categoryGuess?: string;
}

/**
 * Le o PDF da fatura de verdade (o Gemini aceita PDF inline). Diferente de `analyzeInvoicePDF`,
 * LANCA erro quando nao ha chave, a leitura falha ou nao ha itens, para a tela mostrar a falha em vez de dados falsos.
 */
export const extractInvoiceFromPdf = async (base64Pdf: string): Promise<InvoicePdfItem[]> => {
    if (!apiKey) throw new Error('A leitura por IA não está configurada neste ambiente.');
    const prompt = `
        This is a credit card invoice PDF (Brazil). Extract ONLY purchases/charges as a JSON array:
        [{"date": "YYYY-MM-DD", "description": "Merchant", "amount": number (positive), "categoryGuess": "string"}]
        Ignore payments, previous balance, totals, interest summaries. Return ONLY the raw JSON array.
    `;
    let text = '';
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ inlineData: { mimeType: 'application/pdf', data: base64Pdf } }, { text: prompt }] }
        });
        text = response.text || '';
    } catch (error) {
        const raw = error instanceof Error ? error.message : String(error);
        console.error('Gemini PDF Error', error);
        if (/429|quota|RESOURCE_EXHAUSTED/i.test(raw)) throw new Error('O serviço de leitura atingiu o limite de uso. Tente de novo em alguns minutos.');
        if (/401|403|API key|PERMISSION_DENIED/i.test(raw)) throw new Error('A chave do serviço de leitura é inválida ou sem permissão.');
        throw new Error('Não foi possível falar com o serviço de leitura. Verifique a conexão e tente de novo.');
    }
    let parsed: unknown = [];
    try {
        const match = text.match(/\[[\s\S]*\]/);
        parsed = match ? JSON.parse(match[0]) : [];
    } catch {
        throw new Error('A resposta do serviço de leitura veio em formato inesperado. Tente de novo.');
    }
    const MAX_AMOUNT = 1_000_000;
    const validDate = (d: unknown): string => {
        const str = typeof d === 'string' ? d : '';
        return /^\d{4}-\d{2}-\d{2}$/.test(str) && toLocalISODate(parseLocalDate(str)) === str ? str : '';
    };
    const items: InvoicePdfItem[] = (Array.isArray(parsed) ? parsed : [])
        .filter((i): i is { description: string; amount: unknown; date?: unknown; categoryGuess?: string } =>
            !!i && typeof i.description === 'string' && i.description.trim() !== '' && Number(i.amount) > 0 && Number(i.amount) <= MAX_AMOUNT)
        .map(i => ({ date: validDate(i.date), description: i.description.trim(), amount: Math.round(Number(i.amount) * 100) / 100, categoryGuess: typeof i.categoryGuess === 'string' ? i.categoryGuess : undefined }));
    if (items.length === 0) throw new Error('Nenhum lançamento encontrado no PDF.');
    return items;
};
