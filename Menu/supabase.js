// Paste your two values here (Supabase dashboard > Project Settings > API Keys)
const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';
const SUPABASE_KEY = 'YOUR-PUBLISHABLE-OR-ANON-KEY'; // never the secret or service_role key

const db = SUPABASE_URL.includes('YOUR-PROJECT') || !window.supabase
  ? null
  : window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
