
import { createClient } from '@supabase/supabase-js';

// Accessing env from import.meta requires casting in some TS configurations
const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || 'public-anon-key';

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === 'https://placeholder.supabase.co') {
  console.warn('Supabase URLs not found. Initializing with placeholder.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);