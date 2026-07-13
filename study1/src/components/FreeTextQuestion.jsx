import { useState } from 'react';

export default function FreeTextQuestion({ question, onSubmit, submitting, nextLabel = 'Next' }) {
  const [value, setValue] = useState('');
  const isValid = value.trim().length > 0;

  return (
    <div>
      <div className="question-text">{question.text}</div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={submitting}
      />
      <div style={{ marginTop: 16 }}>
        <button disabled={!isValid || submitting} onClick={() => onSubmit(value.trim())}>
          {submitting ? 'Submitting…' : nextLabel}
        </button>
      </div>
    </div>
  );
}
