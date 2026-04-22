# Implementation Plan

- [x] 1. Set up project structure and core interfaces


  - Scaffold monorepo with `/backend` (FastAPI), `/frontend` (React PWA), `/services` (AI microservices)
  - Define shared TypeScript interfaces for Session, Response, AssessmentResult, IntegrityResult, FitmentResult
  - Define Python Pydantic models matching the data models in the design
  - _Requirements: 1.1, 2.1, 4.5, 5.5, 7.1_



- [ ] 2. Implement database schema and migrations
  - [ ] 2.1 Create PostgreSQL schema with pgvector extension
    - Write Alembic migration for all tables: Session, Response, AssessmentResult, IntegrityResult, FitmentResult, Question, FaceEmbedding
    - Enable pgvector extension; add VECTOR columns to Question and FaceEmbedding tables
    - _Requirements: 4.5, 5.5, 6.1_
  - [ ]* 2.2 Write migration tests
    - Verify all tables and indexes are created correctly on a test database
    - _Requirements: 4.5, 6.1_

- [ ] 3. Build candidate onboarding and device check (PWA)
  - [ ] 3.1 Implement language selection screen
    - Render language options (Kannada, Hindi, English) with localised labels
    - Persist selection to session state
    - _Requirements: 1.2, 1.3_
  - [ ] 3.2 Implement candidate profile form
    - Collect name, district (dropdown), skill domain (dropdown), preferred language
    - Client-side validation before submission
    - _Requirements: 1.5_
  - [ ] 3.3 Implement device capability check screen
    - Request camera and microphone permissions via browser API
    - Display language-appropriate error and halt session if permissions denied

    - _Requirements: 1.4_

- [ ] 4. Implement Interview Orchestrator Service (FastAPI)
  - [-] 4.1 Implement session creation endpoint


    - `POST /sessions` — create Session record, return session_id and first question
    - Select questions from Question table filtered by skill_domain and language
    - _Requirements: 2.3, 1.5_
  - [ ] 4.2 Implement question delivery endpoint
    - `GET /sessions/{id}/question` — return next unanswered question text and audio URL
    - Return 204 when all questions are answered
    - _Requirements: 2.1, 2.3_
  - [ ] 4.3 Implement response upload endpoint
    - `POST /sessions/{id}/response` — accept media file, store to object storage, create Response record
    - Trigger STT call; store transcript and stt_confidence on Response
    - If stt_confidence < 0.5, return a retry prompt flag to the client
    - _Requirements: 2.2, 3.4_
  - [ ] 4.4 Implement session completion endpoint
    - `POST /sessions/{id}/complete` — set Session.status = completed, publish async event to trigger Assessment and Integrity processing
    - _Requirements: 4.1, 5.1_
  - [ ]* 4.5 Write integration tests for orchestrator endpoints
    - Test full question sequence, response upload, and session completion flow


    - _Requirements: 2.2, 2.3_



- [ ] 5. Integrate STT Service
  - [ ] 5.1 Implement STT service wrapper
    - Wrap IndicWhisper (AI4Bharat) for Kannada/Hindi; wrap Google Cloud STT as fallback for Hindi/English
    - Return transcript, word-level confidence, and detected language
    - _Requirements: 3.1, 3.2, 3.3_
  - [ ] 5.2 Implement retry and fallback logic
    - Retry STT call 2x with 2s backoff on failure; flag response as unscored if all retries fail
    - _Requirements: 3.4_
  - [ ]* 5.3 Measure WER on dialect test set
    - Run STT on 50 curated clips per dialect; compute WER; assert < 25% for Kannada, < 20% for Hindi/English
    - _Requirements: 3.2, 3.3_

- [ ] 6. Integrate TTS Service
  - Implement TTS wrapper calling IndicTTS for Kannada and Google Cloud TTS for Hindi/English
  - Pre-generate and cache audio files per question+language pair; store URL in Question.audio_url
  - _Requirements: 3.5, 2.1_

- [ ] 7. Build interview UI in PWA
  - [ ] 7.1 Implement question display and audio playback component
    - Render question text and auto-play TTS audio on question load
    - Show progress indicator (question N of M)
    - _Requirements: 2.1_
  - [ ] 7.2 Implement response recording component
    - Use MediaRecorder API to capture video+audio
    - Show recording timer; tolerate silence up to 4 seconds before auto-advancing
    - Upload recorded media to `POST /sessions/{id}/response`
    - _Requirements: 2.4, 2.2_
  - [ ] 7.3 Implement repeat-prompt UI
    - When server returns retry flag (stt_confidence < 0.5), display language-appropriate prompt and re-enable recording once
    - _Requirements: 3.4_
  - [ ] 7.4 Implement session completion screen
    - Display confirmation message in candidate's language after `POST /sessions/{id}/complete`
    - _Requirements: 1.2_

- [ ] 8. Implement Assessment Engine Service
  - [ ] 8.1 Implement response embedding and relevance scoring
    - Generate sentence embedding for each transcript using a multilingual model (e.g. paraphrase-multilingual-mpnet)
    - Compute cosine similarity against Question.expected_embedding; map to 0–100 relevance score
    - _Requirements: 4.1, 4.2_
  - [ ] 8.2 Implement completeness scoring
    - Compute keyword/concept coverage ratio of transcript against Question.reference_concepts
    - Map coverage ratio to 0–100 completeness score
    - _Requirements: 4.1, 4.2_
  - [ ] 8.3 Implement clarity scoring
    - Score fluency using LLM perplexity or a grammar/fluency classifier on the transcript
    - Map to 0–100 clarity score
    - _Requirements: 4.1, 4.2_
  - [ ] 8.4 Implement aggregate score computation and insufficient response detection
    - Compute weighted average: Relevance 40%, Completeness 35%, Clarity 25%
    - Set score = 0 and is_insufficient = true for responses with fewer than 5 words
    - Persist all scores to Response and AssessmentResult tables
    - _Requirements: 4.2, 4.4, 4.5_
  - [ ] 8.5 Implement LLM session summary generation
    - Call GPT-4o (or equivalent) with all transcripts to generate a written English summary
    - Store summary in AssessmentResult.summary_text within 30 seconds of session completion
    - _Requirements: 4.3_
  - [ ]* 8.6 Write unit tests for scoring logic
    - Test weighted average computation, insufficient response detection, and boundary score values
    - _Requirements: 4.2, 4.4_

- [ ] 9. Implement Integrity & Duplicate Detection Service
  - [ ] 9.1 Implement face detection and KYC frame extraction
    - Extract first frame of session video; run InsightFace detection
    - Block session if face confidence < 0.8; store kyc_frame_url and face_confidence
    - _Requirements: 5.1_
  - [ ] 9.2 Implement periodic face presence checks
    - Sample video frames at 30-second intervals; run face detection on each
    - Log results to IntegrityResult.face_check_log
    - Flag session for manual verification if two consecutive checks fall below 0.6
    - _Requirements: 5.2, 5.3_
  - [ ] 9.3 Implement audio SNR analysis
    - Analyse SNR of each response audio track
    - Flag individual responses below threshold; flag session as low-confidence if > 30% of responses are flagged
    - _Requirements: 5.4, 5.5_
  - [ ] 9.4 Implement face embedding generation and duplicate search
    - Generate 512-dim face embedding using InsightFace; store in FaceEmbedding table (pgvector)
    - Query pgvector for nearest neighbours in same district; flag as suspected duplicate if similarity > 0.92
    - _Requirements: 6.1, 6.2_
  - [ ] 9.5 Implement profile-based duplicate detection
    - Query for sessions with same name + district + skill_domain within 24 hours
    - Flag submissions beyond the first as duplicate attempts
    - _Requirements: 6.3_
  - [ ] 9.6 Implement integrity score computation and anomaly flagging
    - Apply penalty formula from design; clamp score to [0, 100]
    - Set anomaly_count; if anomaly_count ≥ 2 or integrity_score < 40, mark session as Suspected Duplicate/Fraud
    - Persist IntegrityResult record
    - _Requirements: 6.4, 6.5_
  - [ ]* 9.7 Write integration tests for duplicate detection
    - Test two sessions with matching embeddings in same district; verify duplicate flag and linked session_id
    - _Requirements: 6.2_

- [ ] 10. Implement Fitment Classifier Service
  - [ ] 10.1 Implement classification rule engine
    - Read AssessmentResult.aggregate_score and IntegrityResult.integrity_score for a session
    - Apply the four classification rules from the design; write fitment_category to FitmentResult
    - Set skill_domain from Session.skill_domain; set admin_action = pending
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [ ]* 10.2 Write unit tests for all classification branches
    - Test each of the four rule branches with boundary values
    - _Requirements: 7.3, 7.4, 7.5, 7.6_

- [ ] 11. Build Admin Dashboard API
  - [ ] 11.1 Implement session list endpoint with filters
    - `GET /admin/sessions` — paginated, filterable by district, skill_domain, fitment_category, language, date range
    - _Requirements: 8.1_
  - [ ] 11.2 Implement session detail endpoint
    - `GET /admin/sessions/{id}` — return full session with responses, scores, integrity result, fitment result
    - _Requirements: 8.2_
  - [ ] 11.3 Implement admin action endpoint
    - `PUT /admin/sessions/{id}/action` — accept shortlisted/referred/escalated/rejected; update FitmentResult.admin_action with optimistic locking
    - Return HTTP 409 on concurrent update conflict
    - _Requirements: 8.3_
  - [ ] 11.4 Implement stats endpoint
    - `GET /admin/stats` — return counts per fitment_category and per skill_domain; refresh within 60 seconds
    - _Requirements: 8.4_
  - [ ]* 11.5 Write integration tests for admin endpoints
    - Test filter combinations, action updates, and stats accuracy
    - _Requirements: 8.1, 8.3, 8.4_

- [ ] 12. Build Admin Dashboard Web App
  - [ ] 12.1 Implement session list view with filters
    - Render paginated table with district, skill domain, fitment category, language, date filters
    - Visually distinguish Suspected Duplicate/Fraud rows
    - _Requirements: 8.1, 8.5_
  - [ ] 12.2 Implement session detail view
    - Display interview summary, per-question scores, aggregate score, integrity score, fitment category
    - Show linked duplicate session side-by-side when applicable
    - _Requirements: 8.2, 8.5_
  - [ ] 12.3 Implement admin action panel
    - Shortlist / Refer / Escalate / Reject buttons on session detail view
    - Optimistic UI update; show error on 409 conflict
    - _Requirements: 8.3_
  - [ ] 12.4 Implement summary statistics panel
    - Display total candidates, counts per fitment category, counts per skill domain
    - Poll stats endpoint every 60 seconds
    - _Requirements: 8.4_
  - [ ] 12.5 Implement JWT-based admin authentication
    - Login screen; store JWT in memory (not localStorage); attach to all admin API requests
    - Role-based view differences: district admin sees own district only; state admin sees all
    - _Requirements: 8.6_
