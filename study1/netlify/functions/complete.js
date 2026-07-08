import { getSupabaseClient } from './lib/supabase.js';

// Prolific completion code is a config value (env var), not hardcoded in
// source, so it can be updated per study without a code change. Set
// PROLIFIC_COMPLETION_CODE in the Netlify dashboard before recruitment.
const FALLBACK_CODE = 'COMPLETION_CODE_NOT_SET';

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

  const { participant_id } = body;
  if (!participant_id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'participant_id is required' }) };
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('participants')
      .update({ completed: true, completed_at: new Date().toISOString() })
      .eq('id', participant_id);

    if (error) throw new Error(error.message);

    const completionCode = process.env.PROLIFIC_COMPLETION_CODE || FALLBACK_CODE;

    return { statusCode: 200, body: JSON.stringify({ completion_code: completionCode }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
