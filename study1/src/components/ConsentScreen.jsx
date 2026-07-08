import { useState } from 'react';

// Copy mirrors the approved consent form. TODO: swap the placeholder
// Terms of Service / Privacy Policy links below for real ResearchChatAI URLs
// once that service is set up.
export default function ConsentScreen({ onConsent }) {
  const [checked, setChecked] = useState(false);

  return (
    <div>
      <div className="consent-box">
        <p className="consent-heading">Consent form</p>
        <p>Please read the consent form carefully:</p>

        <p>
          By ticking the box below, you consent that Dr. Emir Efendić
          (e.efendic@maastrichtuniversity.nl) from Maastricht University, may use the
          information obtained through this survey for research purposes. Information such as
          age and gender is gathered only for analysis and validation purposes.
        </p>

        <ul>
          <li>The data will only be accessed and analyzed by researchers involved in the project.</li>
          <li>
            The data will be stored in anonymized form on the server of University Maastricht to
            allow assessment and validation by educational accreditation bodies or research
            ethics committees.
          </li>
          <li>
            Consent is given in the Data Protection Regulation Article 6*, section. 1, point a,
            see. § 3 and may be revoked at any time by contacting Emir Efendić, cf. Data
            Protection Regulation Article 7**, section. 3.
          </li>
          <li>
            We refer to University Maastricht&rsquo;s data processing policy:{' '}
            <a
              href="https://www.maastrichtuniversity.nl/support/um-employees/you-and-your-work/legislation/privacy-regulations"
              target="_blank"
              rel="noreferrer"
            >
              https://www.maastrichtuniversity.nl/support/um-employees/you-and-your-work/legislation/privacy-regulations
            </a>
          </li>
          <li>
            In the study, you will work with an AI research agent. By clicking I consent, you
            agree that you have read and agree with the{' '}
            <a href="#" onClick={(e) => e.preventDefault()}>Terms of Service</a> and the{' '}
            <a href="#" onClick={(e) => e.preventDefault()}>Privacy Policy</a> of ResearchChatAI.
          </li>
        </ul>

        <p>
          You may contact Emir Efendić (e.efendic@maastrichtuniversity.nl) at any time with
          requests for enforcement of the following rights:
        </p>

        <ul>
          <li>Right to access: I have the right to gain insight into my information processed by the data controller.</li>
          <li>The right to rectification: I have the right to correct my information processed by the data controller.</li>
          <li>The right to be forgotten / deleted: I have the right to delete my information processed by the data controller.</li>
          <li>Data Portability Right: I have the right to receive my data processed by the data controller in a machine-readable format.</li>
        </ul>

        <p>
          Right to restrict treatment: I have the right to object and restrict the processing of
          my data processed by the data controller.
        </p>

        <p>If you do not consent and thus do not want to participate, simply close the browser window.</p>

        <label className="consent-checkbox">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          I CONSENT
        </label>
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="arrow-button" disabled={!checked} onClick={onConsent}>
          &rarr;
        </button>
      </div>
    </div>
  );
}
