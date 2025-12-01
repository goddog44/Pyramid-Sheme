import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL et Anon Key sont requis');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper pour obtenir le token d'authentification
export const getAuthToken = async (): Promise<string | null> => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
};

// Base URL pour les Edge Functions
export const FUNCTIONS_URL = `${supabaseUrl}/functions/v1`;