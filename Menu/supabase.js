// Supabase connection (public values only)
const SUPABASE_URL = 'https://vnhbnbokudmnptgbqbkx.supabase.co';
const SUPABASE_KEY = 'sb_publishable__heCT36JsdlYppY9uLxSwg_yuo2t1Pb'; // never the secret or service_role key

const db = !window.supabase
  ? null
  : window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      // Owner: the login is forgotten when the app is closed. Customer menu: never uses a login.
      auth: location.pathname.includes('owner')
        ? { storage: window.sessionStorage }
        : { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'cafe-customer' }
    });

// Remove the login saved by the old version
try { localStorage.removeItem('sb-vnhbnbokudmnptgbqbkx-auth-token'); } catch (e) {}
