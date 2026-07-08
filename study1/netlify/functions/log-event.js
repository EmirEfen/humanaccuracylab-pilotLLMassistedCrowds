import { getSupabaseClient } from './lib/supabase.js';

// Logs tab-switch / attention events (see attention_events in sql/schema.sql).
// Called silently from the frontend on visibilitychange — never blocks or
// surfaces errors to the participant, so failures here are logged
// server-side only and swallowed by the caller.
export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  const { participant_id, event_type } = body;
  if (!participant_id || !['tab_hidden', 'tab_visible'].includes(event_type)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'participant_id and a valid event_type are required' }) };
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('attention_events')
      .insert({ participant_id, event_type });

    if (error) throw new Error(error.message);

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
