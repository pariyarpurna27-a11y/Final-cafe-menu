// Supabase connection (public values only)
const SUPABASE_URL = 'https://wglpwmbodwyamedwzocw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KczLAe6pH2R8NO6pzZYHWA_9Er67gHI'; // never the secret or service_role key

const db = !window.supabase
  ? null
  : window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
