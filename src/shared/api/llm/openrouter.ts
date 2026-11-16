import { LlmChatOptions, LlmContentPart, LlmError, LlmMessage, LlmProvider } from './types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.5-flash';
const DEFAULT_TIMEOUT_MS = 60_000;

const toApiPart = (part: LlmContentPart) => {
  switch (part.type) {
    case 'text':
      return { type: 'text', text: part.text };
    case 'image':
      return { type: 'image_url', image_url: { url: `data:${part.mimeType};base64,${part.base64}` } };
    case 'pdf':
      return { type: 'file', file: { filename: part.filename, file_data: `data:application/pdf;base64,${part.base64}` } };
  }
};

const toApiMessage = (m: LlmMessage) => ({
  role: m.role,
  content: typeof m.content === 'string' ? m.content : m.content.map(toApiPart),
});

export const createOpenRouterProvider = (apiKey: string | undefined, defaultModel?: string): LlmProvider => ({
  name: 'openrouter',
  isConfigured: () => !!apiKey,
  async chat(messages, options: LlmChatOptions = {}) {
    if (!apiKey) throw new LlmError('not_configured', 'A leitura por IA não está configurada neste ambiente.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://unifinan.app',
          'X-Title': 'UniFinan',
        },
        body: JSON.stringify({
          model: options.model || defaultModel || DEFAULT_MODEL,
          messages: messages.map(toApiMessage),
          temperature: options.temperature ?? 0.2,
          ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
        }),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new LlmError('timeout', 'O serviço de IA demorou demais para responder. Tente de novo.');
      }
      throw new LlmError('network', 'Não foi possível falar com o serviço de IA. Verifique a conexão e tente de novo.');
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 || res.status === 403) throw new LlmError('auth', 'A chave do serviço de IA é inválida ou sem permissão.');
    if (res.status === 402) throw new LlmError('quota', 'O crédito do serviço de IA acabou.');
    if (res.status === 429) throw new LlmError('rate_limit', 'O serviço de IA atingiu o limite de uso. Tente de novo em alguns minutos.');
    if (!res.ok) throw new LlmError('network', 'O serviço de IA está indisponível no momento. Tente de novo.');
    let data: { choices?: { message?: { content?: unknown } }[] };
    try {
      data = await res.json();
    } catch {
      throw new LlmError('bad_response', 'A resposta do serviço de IA veio em formato inesperado. Tente de novo.');
    }
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new LlmError('bad_response', 'A resposta do serviço de IA veio vazia. Tente de novo.');
    }
    return content;
  },
});
