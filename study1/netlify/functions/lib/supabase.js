import { createClient } from '@supabase/supabase-js';

// Placed in lib/ (not directly in netlify/functions/) so Netlify's function
// bundler does not treat this file itself as a callable endpoint.
//
// Uses the service_role key deliberately — these functions run server-side
// only and need to bypass RLS to write participant/response rows. Never
// expose SUPABASE_SERVICE_KEY to the frontend.
let client;

export function getSupabaseClient() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) {
    throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY are not set');
  }

  client = createClient(url, key, {
    auth: { persistSession: false }
  });
  return client;
}
