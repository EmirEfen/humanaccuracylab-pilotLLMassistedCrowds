import { useState } from 'react';

const OPTIONS = [
  { value: 'prolific', label: "I'm a prolific participant" },
  { value: 'student', label: 'I am a student participating for course credit' },
  { value: 'curious', label: 'I am just curious about the setup and would like to try out your study' }
];

export default function SourceScreen({ onSelect }) {
  const [choice, setChoice] = useState(null);

  return (
    <div>
      <div className="question-text">Please let us know where you are coming from?</div>

      <div className="radio-group">
        {OPTIONS.map((opt) => (
          <label key={opt.value} className="radio-option">
            <input
              type="radio"
              name="source"
              value={opt.value}
              checked={choice === opt.value}
              onChange={() => setChoice(opt.value)}
            />
            {opt.label}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" disabled={!choice} onClick={() => onSelect(choice)}>
          &rarr;
        </button>
      </div>
    </div>
  );
}
