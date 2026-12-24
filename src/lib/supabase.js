import { createClient } from '@supabase/supabase-js'

// These two values come from .env.local (see .env.example).
// Only the project URL and the PUBLIC anon key belong here.
// Never put the database password or a service_role key in this app.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// If the values are missing, supabase is null and the app uses its built-in demo FAQs.
export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null
