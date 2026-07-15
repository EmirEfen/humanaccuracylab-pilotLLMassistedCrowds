import { useEffect, useRef, useState } from 'react';
import {
  assignParticipant,
  fetchQuestions,
  submitResponse,
  completeParticipant,
  logAttentionEvent
} from './api.js';
import WelcomeScreen from './components/WelcomeScreen.jsx';
import SourceScreen from './components/SourceScreen.jsx';
import ProlificIdScreen from './components/ProlificIdScreen.jsx';
import ConsentScreen from './components/ConsentScreen.jsx';
import InstructionsScreen from './components/InstructionsScreen.jsx';
import DemographicsScreen from './components/DemographicsScreen.jsx';
import ProbabilityQuestion from './components/ProbabilityQuestion.jsx';
import FreeTextQuestion from './components/FreeTextQuestion.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import CompletionScreen from './components/CompletionScreen.jsx';

// Participant identity lives only in React state for the life of the tab —
// no localStorage/sessionStorage, per the spec's no-persistence norm.
//
// Stage flow: welcome -> source -> [prolific_id] -> consent -> loading ->
// instructions -> active -> demographics -> complete
// The /assign call (and the participant row it creates) is deferred until
// consent is given, so nothing is written to the DB before that point.
export default function App() {
  const [stage, setStage] = useState('welcome');
  const [error, setError] = useState(null);
  const [participant, setParticipant] = useState(null); // { internalId, condition }
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [completionCode, setCompletionCode] = useState(null);

  const [source, setSource] = useState(null);
  const [prolificId, setProlificId] = useState(() => {
    const url = new URL(window.location.href);
    return url.searchParams.get('PROLIFIC_PID') || '';
  });

  // Tab-switch / attention tracking. Logged silently to Supabase
  // (attention_events table) — not shown to the participant. Only counts
  // while they're actually in the instructions/question stages.
  const stageRef = useRef(stage);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    if (!participant) return undefined;

    function handleVisibilityChange() {
      if (!['instructions', 'active', 'demographics'].includes(stageRef.current)) return;
      const eventType = document.hidden ? 'tab_hidden' : 'tab_visible';
      logAttentionEvent({ participantId: participant.internalId, eventType }).catch(() => {
        // Non-critical — never block or error out the study over a logging failure.
      });
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [participant]);

  function handleSourceSelect(choice) {
    setSource(choice);
    setStage(choice === 'prolific' ? 'prolific_id' : 'consent');
  }

  function handleProlificIdSubmit(id) {
    setProlificId(id);
    setStage('consent');
  }

  async function handleConsent() {
    setStage('loading');
    setError(null);
    try {
      const [assignRes, questionList] = await Promise.all([
        assignParticipant({
          prolificPid: source === 'prolific' ? prolificId : undefined,
          source,
          consent: true
        }),
        fetchQuestions()
      ]);
      setParticipant({ internalId: assignRes.internal_id, condition: assignRes.condition });
      setQuestions(questionList);
      setStage('instructions');
    } catch (err) {
      setError(err.message);
      setStage('error');
    }
  }

  async function handleAnswer(answerValue) {
    const question = questions[index];
    setSubmitting(true);
    setError(null);
    try {
      await submitResponse({
        participantId: participant.internalId,
        questionId: question.id,
        questionType: question.type,
        answerValue
      });

      if (index + 1 < questions.length) {
        setIndex(index + 1);
      } else {
        setStage('demographics');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Fixed post-prediction questionnaire (gender, age, engagement methods,
  // true/false attention check) — submitted as a batch, then /complete.
  async function handleDemographicsSubmit(answers) {
    setSubmitting(true);
    setError(null);
    try {
      await Promise.all([
        submitResponse({ participantId: participant.internalId, questionId: 'gender', questionType: 'single_choice', answerValue: answers.gender }),
        submitResponse({ participantId: participant.internalId, questionId: 'age', questionType: 'numeric', answerValue: answers.age }),
        submitResponse({ participantId: participant.internalId, questionId: 'engagement_methods', questionType: 'multi_select', answerValue: answers.engagement_methods }),
        submitResponse({ participantId: participant.internalId, questionId: 'sun_check', questionType: 'true_false', answerValue: answers.sun_check })
      ]);

      const { completion_code } = await completeParticipant(participant.internalId);
      setCompletionCode(completion_code);
      setStage('complete');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const showChat = participant && (participant.condition === 'llm_anthropic' || participant.condition === 'llm_openai');

  return (
    <div className="app-shell">
      {stage === 'welcome' && (
        <div className="card">
          <WelcomeScreen onContinue={() => setStage('source')} />
        </div>
      )}

      {stage === 'source' && (
        <div className="card">
          <SourceScreen onSelect={handleSourceSelect} />
        </div>
      )}

      {stage === 'prolific_id' && (
        <div className="card">
          <ProlificIdScreen initialValue={prolificId} onSubmit={handleProlificIdSubmit} />
        </div>
      )}

      {stage === 'consent' && (
        <div className="card">
          <ConsentScreen onConsent={handleConsent} />
        </div>
      )}

      {stage === 'loading' && <div className="card">Loading study…</div>}

      {stage === 'error' && (
        <div className="card">
          <div className="error-banner">{error || 'Something went wrong.'}</div>
        </div>
      )}

      {stage === 'instructions' && participant && (
        <div className="card">
          <InstructionsScreen
            questionCount={questions.length}
            condition={participant.condition}
            onContinue={() => setStage('active')}
          />
        </div>
      )}

      {stage === 'active' && participant && questions.length > 0 && (
        // Keyed on the question id so the WHOLE subtree (question input +
        // chat) remounts together on every question — one key per card,
        // not one per sibling (siblings sharing a key is what caused the
        // duplicate-question rendering bug).
        <div className="card" key={questions[index].id}>
          <div className="meta-row">
            <span>Question {index + 1} of {questions.length}</span>
          </div>

          {error && <div className="error-banner">{error}</div>}

          {questions[index].type === 'probability' && (
            <ProbabilityQuestion
              question={questions[index]}
              onSubmit={handleAnswer}
              submitting={submitting}
              nextLabel="Go to the next question"
            />
          )}
          {questions[index].type === 'free_text' && (
            <FreeTextQuestion
              question={questions[index]}
              onSubmit={handleAnswer}
              submitting={submitting}
              nextLabel="Go to the next question"
            />
          )}

          {showChat && (
            <ChatPanel
              participantId={participant.internalId}
              questionId={questions[index].id}
            />
          )}
        </div>
      )}

      {stage === 'demographics' && participant && (
        <div className="card">
          {error && <div className="error-banner">{error}</div>}
          <DemographicsScreen onSubmit={handleDemographicsSubmit} submitting={submitting} />
        </div>
      )}

      {stage === 'complete' && <CompletionScreen completionCode={completionCode} />}
    </div>
  );
}
