import { useState } from 'react';

export default function ProlificIdScreen({ initialValue, onSubmit }) {
  const [value, setValue] = useState(initialValue || '');
  const trimmed = value.trim();

  return (
    <div>
      <div className="question-text">Please paste your Prolific ID</div>
      <p>You can find this on the Prolific study page before you started this survey.</p>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Prolific ID"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && trimmed) onSubmit(trimmed);
        }}
      />
      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" disabled={!trimmed} onClick={() => onSubmit(trimmed)}>
          &rarr;
        </button>
      </div>
    </div>
  );
}
