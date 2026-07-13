// Thin wrappers around the Netlify Functions. All calls are relative so this
// works identically in `netlify dev` and in production.

const FN_BASE = '/.netlify/functions';

async function asJson(res) {
  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    const message = body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body;
}

export async function assignParticipant({ prolificPid, source, consent } = {}) {
  const params = new URLSearchParams();
  if (prolificPid) params.set('prolific_pid', prolificPid);
  if (source) params.set('source', source);
  if (consent) params.set('consent', 'true');
  const qs = params.toString();
  const res = await fetch(`${FN_BASE}/assign${qs ? `?${qs}` : ''}`);
  return asJson(res);
}

export async function submitResponse({ participantId, questionId, questionType, answerValue }) {
  const res = await fetch(`${FN_BASE}/submit-response`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participant_id: participantId,
      question_id: questionId,
      question_type: questionType,
      answer_value: answerValue
    })
  });
  return asJson(res);
}

export async function sendChatMessage({ participantId, questionId, message, isPractice }) {
  const res = await fetch(`${FN_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participant_id: participantId,
      question_id: questionId,
      message,
      is_practice: !!isPractice
    })
  });
  return asJson(res);
}

export async function completeParticipant(participantId) {
  const res = await fetch(`${FN_BASE}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ participant_id: participantId })
  });
  return asJson(res);
}

export async function fetchQuestions() {
  const res = await fetch('/config/questions.json');
  if (!res.ok) throw new Error('Could not load question config');
  return res.json();
}

export async function verifyTurnstile(token) {
  const res = await fetch(`${FN_BASE}/verify-turnstile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  return asJson(res);
}

export async function logAttentionEvent({ participantId, eventType }) {
  // Fire-and-forget from the caller's perspective — a failed log call
  // shouldn't block or error out the study for the participant.
  const res = await fetch(`${FN_BASE}/log-event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ participant_id: participantId, event_type: eventType })
  });
  return asJson(res);
}
