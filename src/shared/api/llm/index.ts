import { createOpenRouterProvider } from './openrouter';
import type { LlmProvider } from './types';

export * from './types';

const providerName = (import.meta.env.VITE_LLM_PROVIDER as string | undefined) || 'openrouter';

/** Provedor ativo. Para adicionar outro, implemente `LlmProvider` e registre aqui. */
export const llm: LlmProvider = (() => {
  switch (providerName) {
    case 'openrouter':
    default:
      return createOpenRouterProvider(
        import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined,
        import.meta.env.VITE_LLM_MODEL as string | undefined,
      );
  }
})();
