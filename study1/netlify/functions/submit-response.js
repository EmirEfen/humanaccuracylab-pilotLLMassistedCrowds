import { getSupabaseClient } from './lib/supabase.js';

const VALID_TYPES = ['probability', 'free_text', 'single_choice', 'numeric', 'multi_select', 'true_false'];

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

  const { participant_id, question_id, question_type, answer_value, response_time_ms } = body;

  if (!participant_id || !question_id || !question_type) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'participant_id, question_id, question_type are required' })
    };
  }

  if (!VALID_TYPES.includes(question_type)) {
    return { statusCode: 400, body: JSON.stringify({ error: `question_type must be one of ${VALID_TYPES.join(', ')}` }) };
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('responses').insert({
      participant_id,
      question_id,
      question_type,
      answer_value: answer_value ?? null,
      response_time_ms: Number.isFinite(response_time_ms) ? Math.round(response_time_ms) : null
    });

    if (error) throw new Error(error.message);

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
