// Supabase connection (public values only)
const SUPABASE_URL = 'https://vnhbnbokudmnptgbqbkx.supabase.co';
const SUPABASE_KEY = 'sb_publishable__heCT36JsdlYppY9uLxSwg_yuo2t1Pb'; // never the secret or service_role key

const db = !window.supabase
  ? null
  : window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
