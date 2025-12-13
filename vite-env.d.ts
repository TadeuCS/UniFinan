/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GEMINI_API_KEY: string
  readonly VITE_OPENAI_API_KEY: string
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_ONESIGNAL_APP_ID: string
  readonly VITE_ONESIGNAL_API_KEY: string
  readonly VITE_BELVO_SECRET_ID: string
  readonly VITE_BELVO_SECRET_PASSWORD: string
  readonly VITE_STRIPE_SECRET_KEY: string
  readonly VITE_UPSTASH_REST_URL: string
  readonly VITE_UPSTASH_REST_TOKEN: string
  readonly VITE_SENTRY_DSN: string
  readonly VITE_POSTHOG_API_KEY: string
  readonly VITE_EXCHANGE_RATE_API_KEY: string
  readonly VITE_IS_DEMO_MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
