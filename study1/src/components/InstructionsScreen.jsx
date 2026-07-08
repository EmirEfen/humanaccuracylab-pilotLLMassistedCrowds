const LLM_CONDITIONS = ['llm_anthropic', 'llm_openai'];

export default function InstructionsScreen({ questionCount, condition, onContinue }) {
  const showLlmParagraph = LLM_CONDITIONS.includes(condition);

  return (
    <div>
      <div className="question-text">Instructions</div>

      <p>
        In this study, you will answer {questionCount} questions asking you to predict the
        likelihood of future events. Your goal is to be as accurate as possible. If a question
        covers a topic or event you&rsquo;re not familiar with, use your best judgment to give a
        reasonable prediction.
      </p>

      {showLlmParagraph && (
        <p>
          To help you make the predictions you can also use an LLM. Below each question, you
          will see a text box where you can interact with an LLM the same way you would normally
          in everyday life. You will genuinely interact with a state-of-the-art LLM; there is no
          deception.
        </p>
      )}

      <p>Click on &rarr; to start answering questions.</p>

      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" onClick={onContinue}>
          &rarr;
        </button>
      </div>
    </div>
  );
}
