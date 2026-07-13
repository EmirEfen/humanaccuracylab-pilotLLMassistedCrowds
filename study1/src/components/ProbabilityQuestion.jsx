import { useState } from 'react';

export default function ProbabilityQuestion({ question, onSubmit, submitting, nextLabel = 'Next' }) {
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);

  const numeric = Number(value);
  const isValid = value !== '' && Number.isFinite(numeric) && numeric >= 0 && numeric <= 100;

  return (
    <div>
      <div className="question-text">{question.text}</div>
      <input
        type="number"
        min="0"
        max="100"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => setTouched(true)}
        placeholder="0-100"
        disabled={submitting}
      />
      {touched && !isValid && (
        <div style={{ color: '#c0392b', fontSize: 13, marginTop: 6 }}>
          Enter a number between 0 and 100.
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <button
          disabled={!isValid || submitting}
          onClick={() => onSubmit(String(numeric))}
        >
          {submitting ? 'Submitting…' : nextLabel}
        </button>
      </div>
    </div>
  );
}
