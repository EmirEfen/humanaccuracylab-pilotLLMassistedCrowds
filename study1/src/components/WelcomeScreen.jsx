import { useEffect, useRef, useState } from 'react';
import { verifyTurnstile } from '../api.js';

// Public site key — safe to expose client-side, that's how Turnstile works.
// Set VITE_TURNSTILE_SITE_KEY in Netlify (and a local .env for `vite dev`).
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT_ID = 'cf-turnstile-script';

export default function WelcomeScreen({ onContinue }) {
  const widgetHost = useRef(null);
  const widgetId = useRef(null);
  const [token, setToken] = useState(null);
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!SITE_KEY) return; // no key configured — see error shown below

    function renderWidget() {
      if (widgetHost.current && window.turnstile && widgetId.current === null) {
        widgetId.current = window.turnstile.render(widgetHost.current, {
          sitekey: SITE_KEY,
          callback: (t) => {
            setToken(t);
            setError(null);
          },
          'expired-callback': () => setToken(null),
          'error-callback': () => setError('Verification widget could not load. Please refresh the page.')
        });
      }
    }

    if (window.turnstile) {
      renderWidget();
      return;
    }

    let script = document.getElementById(SCRIPT_ID);
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
    script.addEventListener('load', renderWidget);
    return () => script.removeEventListener('load', renderWidget);
  }, []);

  async function handleContinue() {
    if (!token) {
      setError('Please complete the verification above.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const { success } = await verifyTurnstile(token);
      if (success) {
        onContinue();
        return;
      }
      setError('Verification failed — please try again.');
      window.turnstile?.reset(widgetId.current);
      setToken(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div>
      <img src="/hal-logo.png" alt="Human Accuracy Lab" className="hal-logo" />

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

      {SITE_KEY ? (
        <div ref={widgetHost} className="turnstile-widget" />
      ) : (
        <div className="error-banner">
          Verification isn&rsquo;t configured yet (missing VITE_TURNSTILE_SITE_KEY) — the study
          can&rsquo;t start until this is set.
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      <div style={{ marginTop: 16 }}>
        <button
          className="arrow-button"
          aria-label="Begin study"
          disabled={!token || checking}
          onClick={handleContinue}
        >
          {checking ? '…' : '→'}
        </button>
      </div>
    </div>
  );
}
