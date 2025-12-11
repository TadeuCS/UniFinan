import { createClient } from '@supabase/supabase-js'

// Accessing env from import.meta requires casting in some TS configurations
const env = (import.meta as any).env || {}
const supabaseUrl = env.VITE_SUPABASE_URL
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase URLs not found. Initializing with placeholder to prevent crash in Demo Mode.'
  )
}

// Ensure we pass a valid-looking URL to prevent createClient from throwing an error immediately
const safeUrl = supabaseUrl || 'https://placeholder.supabase.co'
const safeKey = supabaseAnonKey || 'placeholder-key'

export const supabase = createClient(safeUrl, safeKey)
