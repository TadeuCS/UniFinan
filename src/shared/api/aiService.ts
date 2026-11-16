import { AppState } from "../types";
import { parseLocalDate, toLocalISODate } from "../lib/date";
import { llm, LlmError } from "./llm";

const userMessage = (text: string) => [{ role: 'user' as const, content: text }];
const extractJson = (text: string, open: '{' | '['): unknown => {
    const match = text.match(open === '{' ? /\{[\s\S]*\}/ : /\[[\s\S]*\]/);
    return match ? JSON.parse(match[0]) : null;
};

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
    const text = await llm.chat(userMessage(prompt));
    return text.trim() || "Continue economizando!";
  } catch (error) {
    console.error("LLM Error", error);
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
        const text = await llm.chat([{ role: 'user', content: [
            { type: 'image', mimeType, base64: base64Image },
            { type: 'text', text: prompt },
        ] }]);
        return extractJson(text, '{');
    } catch (error) {
        console.error("LLM Image Error", error);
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
        const text = await llm.chat(userMessage(prompt));
        const parsed = extractJson(text, '[');
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("LLM PDF Error", error);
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
 * Le o PDF da fatura de verdade. Diferente de `analyzeInvoicePDF`,
 * LANCA erro quando nao ha chave, a leitura falha ou nao ha itens, para a tela mostrar a falha em vez de dados falsos.
 */
export const extractInvoiceFromPdf = async (base64Pdf: string): Promise<InvoicePdfItem[]> => {
    if (!llm.isConfigured()) throw new Error('A leitura por IA não está configurada neste ambiente.');
    const prompt = `
        This is a credit card invoice PDF (Brazil). Extract ONLY purchases/charges as a JSON array:
        [{"date": "YYYY-MM-DD", "description": "Merchant", "amount": number (positive), "categoryGuess": "string"}]
        Ignore payments, previous balance, totals, interest summaries. Return ONLY the raw JSON array.
    `;
    let text = '';
    try {
        text = await llm.chat([{ role: 'user', content: [
            { type: 'pdf', filename: 'fatura.pdf', base64: base64Pdf },
            { type: 'text', text: prompt },
        ] }], { timeoutMs: 120_000 });
    } catch (error) {
        console.error('LLM PDF Error', error);
        if (error instanceof LlmError) throw new Error(error.message);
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
