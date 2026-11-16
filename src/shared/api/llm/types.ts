export type LlmContentPart =
  | { type: 'text'; text: string }
  | { type: 'image'; mimeType: string; base64: string }
  | { type: 'pdf'; filename: string; base64: string };

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | LlmContentPart[];
}

export interface LlmChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

/** Contrato de provedor de LLM. Trocar de provedor = nova implementação + `VITE_LLM_PROVIDER`. */
export interface LlmProvider {
  readonly name: string;
  isConfigured(): boolean;
  chat(_messages: LlmMessage[], _options?: LlmChatOptions): Promise<string>;
}

export type LlmErrorKind = 'not_configured' | 'auth' | 'quota' | 'rate_limit' | 'timeout' | 'network' | 'bad_response';

export class LlmError extends Error {
  readonly kind: LlmErrorKind;
  constructor(kind: LlmErrorKind, message: string) {
    super(message);
    this.name = 'LlmError';
    this.kind = kind;
  }
}
