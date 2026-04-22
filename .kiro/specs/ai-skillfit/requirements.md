# Requirements Document

## Introduction

AI SkillFit is a mobile-first, AI-powered video assessment platform designed to screen and classify blue-collar and polytechnic-skilled job candidates at scale across Karnataka. The system conducts AI-led video interviews in Kannada (including dialects), Hindi, and English; evaluates candidate responses; validates authenticity; detects duplicates and fraud; classifies candidates into fitment categories; and provides government administrators with a decision-support dashboard.

## Glossary

- **AI SkillFit**: The end-to-end AI-powered video assessment and workforce fitment platform.
- **Candidate**: A job-seeker from the blue-collar, polytechnic-skilled, or semi-skilled workforce who undergoes a video interview.
- **AI Interview Agent**: The conversational AI component that conducts structured video interviews via voice and video.
- **Assessment Engine**: The component that evaluates candidate responses for relevance, completeness, communication clarity, and skill confidence.
- **Integrity Layer**: The component responsible for face/voice validation, duplicate detection, and fraud/impersonation detection.
- **Fitment Classifier**: The component that categorises candidates into workforce fitment categories based on assessment and integrity scores.
- **Admin Dashboard**: The web-based interface used by government stakeholders to review, filter, and act on candidate assessments.
- **Fitment Category**: One of four candidate classifications: Job-Ready, Requires Training/Upskilling, Requires Manual Verification, or Low-Confidence/Suspected Duplicate/Fraud.
- **Skill Domain**: A broad occupational grouping — Blue-Collar Trades, Polytechnic-Skilled Roles, or Semi-Skilled Workforce.
- **Confidence Score**: A numeric score (0–100) representing the system's certainty in an assessment or integrity check result.
- **District**: An administrative subdivision of Karnataka used for geographic filtering in the Admin Dashboard.
- **STT**: Speech-to-Text, the process of converting spoken audio to written text.
- **KYC Frame**: A captured video frame used for face presence and visibility validation.

---

## Requirements

### Requirement 1 — Mobile-First Candidate Onboarding

**User Story:** As a candidate, I want to register and begin my video interview from my mobile device, so that I can participate without needing a desktop or formal digital workflow.

#### Acceptance Criteria

1. THE AI SkillFit System SHALL provide a mobile-optimised web or native interface that renders correctly on Android devices with screen widths of 360 px and above.
2. WHEN a candidate opens the interview link, THE AI SkillFit System SHALL present onboarding instructions in the candidate's selected language (Kannada, Hindi, or English) within 3 seconds of page load.
3. WHEN a candidate selects a language during onboarding, THE AI SkillFit System SHALL persist that language preference for the entire interview session.
4. IF a candidate's device does not support camera or microphone access, THEN THE AI SkillFit System SHALL display a clear error message in the candidate's selected language and halt the session before the interview begins.
5. THE AI SkillFit System SHALL collect candidate profile information (name, district, skill domain, preferred language) before initiating the interview session.

---

### Requirement 2 — AI-Led Structured Video Interview

**User Story:** As a candidate, I want to be interviewed by an AI agent that asks me questions by voice and video, so that I can respond naturally without filling out text forms.

#### Acceptance Criteria

1. THE AI Interview Agent SHALL deliver each interview question as synthesised voice audio accompanied by on-screen text in the candidate's selected language.
2. WHEN a candidate completes a spoken response, THE AI Interview Agent SHALL use STT to transcribe the response and proceed to the next question within 5 seconds.
3. THE AI Interview Agent SHALL support a structured question set of 5 to 10 questions per session, covering relevance to the declared skill domain, communication clarity, and basic skill confidence.
4. WHILE a candidate is responding, THE AI Interview Agent SHALL tolerate natural speech patterns including pauses of up to 4 seconds, regional accents, and informal phrasing without terminating the recording.
5. WHERE a candidate responds in a language other than the selected language, THE AI Interview Agent SHALL accept the response and flag it for multilingual processing without interrupting the session.

---

### Requirement 3 — Kannada-First Multilingual Support

**User Story:** As a Kannada-speaking candidate from a rural district, I want the system to understand my dialect and accent, so that I am not disadvantaged by language barriers.

#### Acceptance Criteria

1. THE AI SkillFit System SHALL support speech recognition for Standard Kannada and a minimum of three regional Kannada dialects (North Karnataka, Coastal Karnataka, Old Mysore).
2. WHEN a candidate speaks in a recognised Kannada dialect, THE AI SkillFit System SHALL produce a STT transcript with a word error rate below 25% under normal ambient noise conditions.
3. THE AI SkillFit System SHALL support Hindi and English speech recognition in addition to Kannada, with a word error rate below 20% for each.
4. IF the STT engine returns a confidence score below 0.5 for a candidate response, THEN THE AI SkillFit System SHALL prompt the candidate to repeat the response once before proceeding.
5. THE AI Interview Agent SHALL synthesise voice prompts in Standard Kannada, Hindi, and English using natural-sounding text-to-speech output.

---

### Requirement 4 — Response Assessment and Scoring

**User Story:** As a government administrator, I want each candidate's responses to be automatically evaluated for quality and relevance, so that I can make informed shortlisting decisions without manually reviewing every interview.

#### Acceptance Criteria

1. THE Assessment Engine SHALL evaluate each candidate response against three dimensions: relevance to the question, completeness of the answer, and communication clarity.
2. THE Assessment Engine SHALL assign a numeric score from 0 to 100 for each dimension per response, and compute an aggregate session score as the weighted average across all responses.
3. WHEN all responses in a session are scored, THE Assessment Engine SHALL generate a written summary of the candidate's performance in English within 30 seconds of session completion.
4. IF a candidate provides a response shorter than 5 words after STT transcription, THEN THE Assessment Engine SHALL record a score of 0 for that response and flag it as insufficient.
5. THE Assessment Engine SHALL store individual question scores, dimension scores, aggregate score, and the generated summary in the candidate's session record.

---

### Requirement 5 — Face and Voice Validation

**User Story:** As a government administrator, I want the system to verify that a real person was present and audible throughout the interview, so that I can trust the authenticity of each submission.

#### Acceptance Criteria

1. THE Integrity Layer SHALL capture a KYC Frame at the start of each interview session and verify that a human face is visible with a confidence score of 0.8 or above.
2. WHILE the interview session is active, THE Integrity Layer SHALL perform face presence checks at 30-second intervals and record the result of each check.
3. IF face presence drops below a confidence score of 0.6 for two consecutive checks, THEN THE Integrity Layer SHALL flag the session as requiring manual verification.
4. THE Integrity Layer SHALL analyse the audio track of each response for minimum signal quality, flagging responses where the audio signal-to-noise ratio falls below an acceptable threshold.
5. IF more than 30% of a session's responses are flagged for poor audio quality, THEN THE Integrity Layer SHALL classify the session as low-confidence.

---

### Requirement 6 — Duplicate and Integrity Detection

**User Story:** As a government administrator, I want the system to detect duplicate submissions and suspicious patterns, so that the candidate pool remains trustworthy and free from manipulation.

#### Acceptance Criteria

1. THE Integrity Layer SHALL generate a biometric face embedding from the KYC Frame of each session and compare it against all previously stored embeddings in the same district.
2. WHEN a new session's face embedding matches an existing embedding with a similarity score above 0.92, THE Integrity Layer SHALL flag the new session as a suspected duplicate and link it to the matching session.
3. THE Integrity Layer SHALL detect repeated submission attempts by the same candidate profile (name, district, declared skill domain) within a 24-hour window and flag submissions beyond the first as duplicate attempts.
4. IF a session exhibits two or more integrity anomalies (face absence, audio failure, duplicate match, or response inconsistency), THEN THE Integrity Layer SHALL classify the session as Suspected Duplicate/Fraud.
5. THE Integrity Layer SHALL assign each session an integrity confidence score from 0 to 100, where a score below 40 triggers automatic escalation to the Suspected Duplicate/Fraud fitment category.

---

### Requirement 7 — Candidate Fitment Classification

**User Story:** As a government administrator, I want each candidate to be automatically placed into a fitment category and mapped to a skill domain, so that I can route candidates to jobs, training, or further review efficiently.

#### Acceptance Criteria

1. THE Fitment Classifier SHALL assign every completed session to exactly one fitment category: Job-Ready, Requires Training/Upskilling, Requires Manual Verification, or Low-Confidence/Suspected Duplicate/Fraud.
2. THE Fitment Classifier SHALL map every candidate to exactly one skill domain: Blue-Collar Trades, Polytechnic-Skilled Roles, or Semi-Skilled Workforce, based on the declared skill domain and assessment content.
3. WHEN the aggregate session score is 70 or above and the integrity confidence score is 60 or above, THE Fitment Classifier SHALL assign the Job-Ready category.
4. WHEN the aggregate session score is between 40 and 69 and the integrity confidence score is 60 or above, THE Fitment Classifier SHALL assign the Requires Training/Upskilling category.
5. WHEN the integrity confidence score is between 40 and 59, THE Fitment Classifier SHALL assign the Requires Manual Verification category regardless of the assessment score.
6. WHEN the integrity confidence score is below 40, THE Fitment Classifier SHALL assign the Low-Confidence/Suspected Duplicate/Fraud category.

---

### Requirement 8 — Admin Dashboard

**User Story:** As a government administrator, I want a dashboard where I can filter, review, and act on candidate assessments, so that I can make efficient workforce placement and training decisions.

#### Acceptance Criteria

1. THE Admin Dashboard SHALL display a paginated list of all candidate sessions, filterable by district, skill domain, fitment category, language, and date range.
2. WHEN an administrator selects a candidate session, THE Admin Dashboard SHALL display the interview summary, individual question scores, aggregate score, integrity confidence score, and fitment category.
3. THE Admin Dashboard SHALL provide an action panel on each session record allowing the administrator to shortlist the candidate for a job, refer the candidate to training, escalate for manual verification, or reject the submission.
4. THE Admin Dashboard SHALL display a summary statistics panel showing total candidates assessed, counts per fitment category, and counts per skill domain, updated within 60 seconds of new session completion.
5. IF a session is flagged as Suspected Duplicate/Fraud, THEN THE Admin Dashboard SHALL visually distinguish that record and surface the linked duplicate session for side-by-side comparison.
6. THE Admin Dashboard SHALL be accessible via a standard web browser without requiring additional software installation.
