import ProbabilityQuestion from './ProbabilityQuestion.jsx';
import ChatPanel from './ChatPanel.jsx';

// ADD TEXT HERE if you want a different practice prompt.
const PRACTICE_QUESTION = {
  id: 'practice',
  type: 'probability',
  text: 'ADD TEXT HERE (practice question — try entering a number between 0 and 100, then click Next)'
};

const LLM_CONDITIONS = ['llm_anthropic', 'llm_openai'];

// Not a real study question — no timer, no submit-response call. Just lets
// the participant try the input widget (and, for LLM conditions, send one
// message to the assistant) before the real 10 questions start.
export default function PracticeScreen({ participantId, condition, onContinue }) {
  const showChat = LLM_CONDITIONS.includes(condition);

  return (
    <div>
      <div className="question-text">Practice</div>
      <p>
        This is a practice page so you can get familiar with the interface. Your answer here is
        not recorded and does not count toward the study.
      </p>

      <ProbabilityQuestion question={PRACTICE_QUESTION} onSubmit={onContinue} submitting={false} />

      {showChat && (
        <ChatPanel
          participantId={participantId}
          questionId={PRACTICE_QUESTION.id}
          isPractice
          maxMessages={1}
        />
      )}
    </div>
  );
}
