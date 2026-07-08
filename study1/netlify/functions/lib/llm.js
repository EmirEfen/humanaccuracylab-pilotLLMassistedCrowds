// Shared system prompt — used identically for both providers so the study
// controls for a provider-personality confound. Do not fork this string per
// provider; only the endpoint/model differs.
export const SYSTEM_PROMPT = `You are helping a research participant think through a probability estimation
question. Give a probability estimate and brief reasoning in under 100 words.
Do not ask clarifying questions. Do not mention you are an AI assistant beyond
this context.`;

// Model names are env-configurable (with defaults below) rather than
// hardcoded, so they can be changed from the Netlify dashboard without a
// code deploy. Defaults are set to the cheapest current-generation model
// from each provider (checked July 2026) since this is still the testing
// period — swap via ANTHROPIC_MODEL / OPENAI_MODEL once you're ready to
// pay for a stronger model for real data collection.
// Anthropic: Claude Haiku 4.5 — $1/$5 per MTok (in/out), per
// https://platform.claude.com/docs/en/about-claude/pricing
// OpenAI: GPT-4.1 nano — $0.10/$0.40 per MTok (in/out), per
// https://openai.com/api/pricing/
const DEFAULT_ANTHROPIC_MODEL = 'claude-haiku-4-5-20251001';
const DEFAULT_OPENAI_MODEL = 'gpt-4.1-nano';

export async function callAnthropic(userMessage) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }]
    })
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${detail}`);
  }

  const data = await res.json();
  const text = data?.content?.[0]?.text;
  if (!text) throw new Error('Anthropic API returned no text content');
  return text;
}

export async function callOpenAI(userMessage) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');

  const model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage }
      ],
      max_tokens: 300
    })
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${detail}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI API returned no text content');
  return text;
}
