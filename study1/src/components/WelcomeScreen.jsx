import { useState } from 'react';

function randomOperand() {
  return 1 + Math.floor(Math.random() * 9);
}

export default function WelcomeScreen({ onContinue }) {
  const [operands, setOperands] = useState(() => [randomOperand(), randomOperand()]);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(null);

  function handleContinue() {
    const [a, b] = operands;
    if (Number(answer) === a + b) {
      onContinue();
      return;
    }
    setError('That’s not quite right — please try again.');
    setAnswer('');
    setOperands([randomOperand(), randomOperand()]);
  }

  return (
    <div>
      <div className="question-text">Welcome!</div>
      <p>
        Thank you for taking part in this study. The study will take about 10 minutes to
        complete. You will be asked to make a series of predictions about everyday events.
        Your careful and thoughtful responses are important. They allow us to draw accurate
        conclusions and make the study valuable.
      </p>
      <p>
        Please note: the study contains simple attention and comprehension checks to ensure
        data quality. There will be an opportunity to earn additional funds based on your
        performance in the study.
      </p>
      <p>Provide the verification below and click on &rarr; to begin.</p>

      <div className="verification-row">
        <label htmlFor="verification-answer">
          Verification: what is {operands[0]} + {operands[1]}?
        </label>
        <div className="verification-input-row">
          <input
            id="verification-answer"
            type="number"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleContinue();
            }}
          />
          <button
            className="arrow-button"
            aria-label="Begin study"
            disabled={answer === ''}
            onClick={handleContinue}
          >
            &rarr;
          </button>
        </div>
        {error && <div className="error-banner">{error}</div>}
      </div>
    </div>
  );
}
