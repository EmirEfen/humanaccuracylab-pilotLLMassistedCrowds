import { useState } from 'react';
import { sendChatMessage } from '../api.js';

const MAX_CHARS = 500;
const MAX_USER_MESSAGES = 10;

// UI-side enforcement of the 10-message/500-char caps is UX only — the real
// enforcement lives server-side in /netlify/functions/chat.js.
export default function ChatPanel({ participantId }) {
  const [messages, setMessages] = useState([]); // {role, content}
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const userMessageCount = messages.filter((m) => m.role === 'user').length;
  const capReached = userMessageCount >= MAX_USER_MESSAGES;
  const overLength = draft.length > MAX_CHARS;
  const canSend = draft.trim().length > 0 && !overLength && !capReached && !sending;

  async function handleSend() {
    if (!canSend) return;
    const text = draft.trim();
    setSending(true);
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setDraft('');
    try {
      const { reply } = await sendChatMessage({ participantId, message: text });
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat-panel">
      <div className="question-text" style={{ fontSize: 16 }}>
        Discuss with the assistant (optional)
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="chat-log">
        {messages.map((m, i) => (
          <div key={i} className={`chat-message ${m.role}`}>
            {m.content}
          </div>
        ))}
      </div>
      {capReached ? (
        <div className="meta-row">Message limit reached for this conversation.</div>
      ) : (
        <>
          <div className="chat-input-row">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a message…"
              disabled={sending}
            />
            <button onClick={handleSend} disabled={!canSend}>
              {sending ? '…' : 'Send'}
            </button>
          </div>
          <div className="meta-row">
            <span style={{ color: overLength ? '#c0392b' : undefined }}>
              {draft.length}/{MAX_CHARS} characters
            </span>
            <span>
              {userMessageCount}/{MAX_USER_MESSAGES} messages used
            </span>
          </div>
        </>
      )}
    </div>
  );
}
