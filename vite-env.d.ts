/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GEMINI_API_KEY: string
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_IS_DEMO_MODE: string
  readonly VITE_SKIP_LOGIN: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
