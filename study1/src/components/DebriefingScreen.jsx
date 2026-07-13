export default function DebriefingScreen({ onContinue, submitting }) {
  return (
    <div>
      <div className="question-text">Debriefing</div>

      <p>Thank you for participating in this study.</p>

      <p>
        In this research, we are interested in how good people are at making estimations and
        predictions. Specifically, how providing different instructions and de-biasing techniques
        can impact the accuracy on these types of questions.
      </p>

      <p>
        You were either assigned to a condition where you had a conversation with an AI chat-bot
        or where you answered on your own.
      </p>

      <p>Once you click &rarr; you will have completed this study.</p>

      <p>
        For any questions, please contact: e.efendic@maastritchtuniversity.nl
      </p>

      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" disabled={submitting} onClick={onContinue}>
          {submitting ? '…' : '→'}
        </button>
      </div>
    </div>
  );
}
