import { randomUUID } from 'node:crypto';
import { getSupabaseClient } from './lib/supabase.js';

export async function handler(event) {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const supabase = getSupabaseClient();
    const internalId = randomUUID();
    const prolificPid = event.queryStringParameters?.prolific_pid;

    // Balanced random assignment via the SQL-side advisory lock — see
    // assign_and_create_participant in sql/schema.sql. This is the one
    // operation that must stay serialized under concurrent /assign calls.
    const { data: condition, error: rpcError } = await supabase.rpc(
      'assign_and_create_participant',
      { p_id: internalId }
    );

    if (rpcError) {
      throw new Error(`assign_and_create_participant failed: ${rpcError.message}`);
    }

    if (prolificPid) {
      const { error: paymentError } = await supabase
        .from('participants_payment')
        .insert({ internal_id: internalId, prolific_pid: prolificPid });

      if (paymentError) {
        throw new Error(`participants_payment insert failed: ${paymentError.message}`);
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ internal_id: internalId, condition })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
