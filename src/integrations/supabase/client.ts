import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  console.error('Missing VITE_SUPABASE_URL environment variable. Please add your Supabase project URL.')
  throw new Error('Supabase URL is not configured. Please check your environment variables.')
}

if (!supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_ANON_KEY environment variable. Please add your Supabase anon key.')
  throw new Error('Supabase anon key is not configured. Please check your environment variables.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)