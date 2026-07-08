import { getSupabaseClient } from './lib/supabase.js';

// --------------------------------------------------------------------------
// GDPR BOUNDARY (non-negotiable, see study1-spec.md):
// This function must NEVER query or join `participants_payment`. That table
// holds the Prolific PID and is kept structurally separate from
// participants/responses/llm_messages so that a leak or misconfiguration of
// this export endpoint cannot expose PID-linked response data. The query
// below joins `responses` to `participants` on `id` ONLY. Do not add a join,
// subquery, or select against `participants_payment` here, ever.
// --------------------------------------------------------------------------

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows, columns) {
  const header = columns.join(',');
  const lines = rows.map((row) => columns.map((col) => csvEscape(row[col])).join(','));
  return [header, ...lines].join('\n');
}

export async function handler(event) {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const providedSecret =
    event.queryStringParameters?.secret || event.headers?.['x-export-secret'];
  const expectedSecret = process.env.EXPORT_SECRET;

  if (!expectedSecret) {
    return { statusCode: 500, body: JSON.stringify({ error: 'EXPORT_SECRET is not configured' }) };
  }

  if (!providedSecret || providedSecret !== expectedSecret) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  try {
    const supabase = getSupabaseClient();

    // Join responses -> participants on id only. participants_payment is
    // intentionally never referenced.
    // Note: this is a single CSV covering every participant's responses (one
    // row per response, not one file per participant). participant_started_at
    // / participant_completed_at are repeated on every row for a given
    // participant_id since they're joined in from participants — group by
    // participant_id downstream if you want one line per participant.
    const { data, error } = await supabase
      .from('responses')
      .select(
        'id, participant_id, question_id, question_type, answer_value, created_at, participants(condition, completed, source, created_at, completed_at)'
      )
      .order('participant_id', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    const rows = (data || []).map((r) => ({
      response_id: r.id,
      participant_id: r.participant_id,
      condition: r.participants?.condition ?? '',
      source: r.participants?.source ?? '',
      participant_completed: r.participants?.completed ?? '',
      participant_started_at: r.participants?.created_at ?? '',
      participant_completed_at: r.participants?.completed_at ?? '',
      question_id: r.question_id,
      question_type: r.question_type,
      answer_value: r.answer_value,
      response_created_at: r.created_at
    }));

    const columns = [
      'response_id',
      'participant_id',
      'condition',
      'source',
      'participant_completed',
      'participant_started_at',
      'participant_completed_at',
      'question_id',
      'question_type',
      'answer_value',
      'response_created_at'
    ];

    const csv = toCsv(rows, columns);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="study1_responses.csv"'
      },
      body: csv
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
