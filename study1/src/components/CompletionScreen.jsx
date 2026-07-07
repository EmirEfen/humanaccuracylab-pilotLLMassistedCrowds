export default function CompletionScreen({ completionCode }) {
  return (
    <div className="card">
      <div className="question-text">Thank you — you're done.</div>
      <p>Enter this code on Prolific to confirm completion:</p>
      <div className="completion-code">{completionCode}</div>
    </div>
  );
}
