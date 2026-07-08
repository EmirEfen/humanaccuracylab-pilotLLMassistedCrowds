import { useState } from 'react';

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non_binary', label: 'Non-binary/third gender' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' }
];

const ENGAGEMENT_OPTIONS = [
  { key: 'looked_up_online', label: 'Looked up information online (e.g., Google)' },
  { key: 'asked_llm', label: 'Asked a personal LLM' },
  { key: 'other', label: 'Other' },
  { key: 'none', label: 'None of the above' }
];

// Fixed post-prediction questionnaire — not part of the swappable
// questions.json config, since it's study instrumentation (demographics +
// an engagement-method check + a true/false attention check) rather than
// per-study prediction content.
export default function DemographicsScreen({ onSubmit, submitting }) {
  const [gender, setGender] = useState(null);
  const [age, setAge] = useState('');
  const [engagement, setEngagement] = useState([]);
  const [otherText, setOtherText] = useState('');
  const [sunCheck, setSunCheck] = useState(null);
  const [touched, setTouched] = useState(false);

  function toggleEngagement(key) {
    setEngagement((prev) => {
      if (key === 'none') {
        return prev.includes('none') ? [] : ['none'];
      }
      const withoutNone = prev.filter((k) => k !== 'none');
      return withoutNone.includes(key) ? withoutNone.filter((k) => k !== key) : [...withoutNone, key];
    });
  }

  const ageNum = Number(age);
  const ageValid = age !== '' && Number.isInteger(ageNum) && ageNum >= 18 && ageNum <= 100;
  const engagementValid = engagement.length > 0 && (!engagement.includes('other') || otherText.trim().length > 0);
  const isValid = !!gender && ageValid && engagementValid && (sunCheck === 'true' || sunCheck === 'false');

  function handleSubmit() {
    setTouched(true);
    if (!isValid || submitting) return;
    onSubmit({
      gender,
      age: String(ageNum),
      engagement_methods: JSON.stringify({
        selected: engagement,
        other_text: engagement.includes('other') ? otherText.trim() : ''
      }),
      sun_check: sunCheck
    });
  }

  return (
    <div>
      <div className="question-text">A few last questions</div>

      <div style={{ marginBottom: 24 }}>
        <div className="question-text" style={{ fontSize: 15 }}>What is your gender?</div>
        <div className="radio-group">
          {GENDER_OPTIONS.map((opt) => (
            <label key={opt.value} className="radio-option">
              <input
                type="radio"
                name="gender"
                value={opt.value}
                checked={gender === opt.value}
                onChange={() => setGender(opt.value)}
                disabled={submitting}
              />
              {opt.label}
            </label>
          ))}
        </div>
        {touched && !gender && <div className="error-banner">Please select an option.</div>}
      </div>

      <div style={{ marginBottom: 24 }}>
        <div className="question-text" style={{ fontSize: 15 }}>What is your current age?</div>
        <input
          type="number"
          min="18"
          max="100"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="18-100"
          disabled={submitting}
        />
        {touched && !ageValid && <div className="error-banner">Enter a whole number between 18 and 100.</div>}
      </div>

      <div style={{ marginBottom: 24 }}>
        <div className="question-text" style={{ fontSize: 15 }}>
          When providing answers to the prediction questions, which of these did you engage in?
        </div>
        <div className="radio-group">
          {ENGAGEMENT_OPTIONS.map((opt) => (
            <label key={opt.key} className="radio-option">
              <input
                type="checkbox"
                checked={engagement.includes(opt.key)}
                onChange={() => toggleEngagement(opt.key)}
                disabled={submitting}
              />
              {opt.label}
            </label>
          ))}
        </div>
        {engagement.includes('other') && (
          <input
            type="text"
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            placeholder="Please specify"
            disabled={submitting}
            style={{ marginTop: 8 }}
          />
        )}
        {touched && !engagementValid && (
          <div className="error-banner">
            {engagement.includes('other') && !otherText.trim()
              ? 'Please specify what "other" means.'
              : 'Please select at least one option.'}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 8 }}>
        <div className="question-text" style={{ fontSize: 15 }}>
          State whether this is true or false: I have walked on the surface of the sun.
        </div>
        <div className="radio-group">
          <label className="radio-option">
            <input
              type="radio"
              name="sun_check"
              checked={sunCheck === 'true'}
              onChange={() => setSunCheck('true')}
              disabled={submitting}
            />
            True
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="sun_check"
              checked={sunCheck === 'false'}
              onChange={() => setSunCheck('false')}
              disabled={submitting}
            />
            False
          </label>
        </div>
        {touched && sunCheck === null && <div className="error-banner">Please select true or false.</div>}
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" disabled={submitting} onClick={handleSubmit}>
          {submitting ? '…' : '→'}
        </button>
      </div>
    </div>
  );
}
