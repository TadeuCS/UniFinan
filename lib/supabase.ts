
import { createClient } from '@supabase/supabase-js';

// Accessing env from import.meta requires casting in some TS configurations
const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

// Using provided credentials as fallbacks if env vars are missing
const PROVIDED_URL = 'https://gwviigpckgpqxtfybssd.supabase.co';
const PROVIDED_KEY = 'sb_publishable_-I2AwUhTGXJKpo7m9nitMQ_UUfiB4Ah';

const safeUrl = supabaseUrl || PROVIDED_URL;
const safeKey = supabaseAnonKey || PROVIDED_KEY;

if (!safeUrl || !safeKey || safeUrl === 'https://placeholder.supabase.co') {
  console.warn('Supabase URLs not found. Initializing with placeholder.');
}

export const supabase = createClient(safeUrl, safeKey);
