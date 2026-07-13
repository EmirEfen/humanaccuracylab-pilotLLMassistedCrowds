import { getSupabaseClient } from './lib/supabase.js';
import { callAnthropic, callOpenAI } from './lib/llm.js';

const MAX_MESSAGE_LENGTH = 500;
const MAX_USER_MESSAGES = 10;
// The practice page gets its own, much smaller budget, tracked via the
// is_practice flag so it never eats into the 10-message real-study budget.
const MAX_PRACTICE_MESSAGES = 1;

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

  const { participant_id, question_id, message, is_practice } = body;
  const isPractice = !!is_practice;

  if (!participant_id || typeof message !== 'string' || !message.trim()) {
    return { statusCode: 400, body: JSON.stringify({ error: 'participant_id and message are required' }) };
  }

  if (!question_id || typeof question_id !== 'string') {
    return { statusCode: 400, body: JSON.stringify({ error: 'question_id is required' }) };
  }

  // --- Server-side checks BEFORE calling any LLM API ---
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { statusCode: 400, body: JSON.stringify({ error: `message exceeds ${MAX_MESSAGE_LENGTH} characters` }) };
  }

  try {
    const supabase = getSupabaseClient();

    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .select('condition')
      .eq('id', participant_id)
      .single();

    if (participantError || !participant) {
      return { statusCode: 404, body: JSON.stringify({ error: 'participant not found' }) };
    }

    if (participant.condition === 'control') {
      return { statusCode: 403, body: JSON.stringify({ error: 'chat is not available for this condition' }) };
    }

    // Cap is scoped per (participant, question) — each question is its own
    // conversation with its own 10-message budget, not one study-wide total.
    const { count: userMessageCount, error: countError } = await supabase
      .from('llm_messages')
      .select('id', { count: 'exact', head: true })
      .eq('participant_id', participant_id)
      .eq('question_id', question_id)
      .eq('role', 'user')
      .eq('is_practice', isPractice);

    if (countError) throw new Error(countError.message);

    const cap = isPractice ? MAX_PRACTICE_MESSAGES : MAX_USER_MESSAGES;
    if ((userMessageCount ?? 0) >= cap) {
      return { statusCode: 403, body: JSON.stringify({ error: `message limit of ${cap} reached` }) };
    }

    // Determine next message_index (single incrementing counter per participant).
    const { data: lastMessage, error: lastError } = await supabase
      .from('llm_messages')
      .select('message_index')
      .eq('participant_id', participant_id)
      .order('message_index', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastError) throw new Error(lastError.message);

    const nextIndex = (lastMessage?.message_index ?? -1) + 1;

    const reply =
      participant.condition === 'llm_anthropic'
        ? await callAnthropic(message)
        : await callOpenAI(message);

    const { error: insertError } = await supabase.from('llm_messages').insert([
      { participant_id, role: 'user', content: message, message_index: nextIndex, is_practice: isPractice, question_id },
      { participant_id, role: 'assistant', content: reply, message_index: nextIndex + 1, is_practice: isPractice, question_id }
    ]);

    if (insertError) throw new Error(insertError.message);

    return { statusCode: 200, body: JSON.stringify({ reply }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
