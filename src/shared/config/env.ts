// Environment Variables
// ATENCAO: toda variavel VITE_* e embutida no bundle e fica publica no navegador.
// Aqui so entram valores publicos (URL/anon key do Supabase, flags de demo) e a
// chave do provedor de LLM (OpenRouter; risco conhecido, ver .env.example). Segredos de terceiros
// (Belvo, Stripe, Upstash, OneSignal REST, OpenAI) devem viver em Edge Functions.
export const ENV = {
  OPENROUTER_API_KEY: import.meta.env.VITE_OPENROUTER_API_KEY,
  LLM_PROVIDER: import.meta.env.VITE_LLM_PROVIDER,
  LLM_MODEL: import.meta.env.VITE_LLM_MODEL,
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  IS_DEMO_MODE: import.meta.env.VITE_IS_DEMO_MODE === 'true',
  SKIP_LOGIN: import.meta.env.VITE_SKIP_LOGIN === 'true'
} as const;
