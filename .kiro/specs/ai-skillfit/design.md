# Design Document — AI SkillFit

## Overview

AI SkillFit is a mobile-first, AI-powered video assessment platform for large-scale workforce fitment in Karnataka. The system conducts structured AI-led video interviews in Kannada (with dialect support), Hindi, and English; scores candidate responses; validates session authenticity; detects duplicates and fraud; classifies candidates into fitment categories; and surfaces results through a government admin dashboard.

The architecture is designed for high-volume, low-bandwidth mobile usage across Karnataka's districts, with a strong emphasis on Kannada-first multilingual capability.

---

## Architecture

The system follows a modular, service-oriented architecture with a React PWA mobile frontend, a Python/FastAPI backend, and a set of AI/ML microservices. All components communicate over REST/HTTPS with JWT-based authentication.

```mermaid
graph TD
    A[Candidate Mobile PWA] -->|HTTPS REST| B[API Gateway]
    B --> C[Interview Orchestrator]
    B --> D[Assessment Engine]
    B --> E[Integrity & Duplicate Service]
    B --> F[Fitment Classifier]
    B --> G[Admin Dashboard API]

    C --> H[STT Service - IndicWhisper / Google]
    C --> I[TTS Service - IndicTTS / Google]
    C --> J[(PostgreSQL + pgvector)]

    D --> J
    D --> K[LLM Scoring - GPT-4o / IndicBERT]

    E --> L[Face Detection - InsightFace]
    E --> M[Audio Quality Analyser]
    E --> N[(pgvector - Face Embeddings)]
    E --> J

    F --> J

    G --> J
    G --> P[Admin Web App - React]
```

### Key Architectural Decisions

- PWA over native app: Candidates access via a link — no app store installation required, critical for low-friction rural adoption.
- FastAPI microservices: Each AI concern is independently deployable and scalable.
- PostgreSQL + pgvector: Single database for relational session data and vector similarity search for face embeddings, reducing operational complexity.
- Async post-processing: Assessment scoring and integrity checks run asynchronously after session completion so the candidate UX is not blocked.
- AI4Bharat models (IndicWhisper, IndicTTS): Purpose-built for Indian languages including Kannada dialects, preferred over generic multilingual models.

---

## Components and Interfaces

### 1. Candidate Mobile PWA

Responsibilities:
- Language selection and candidate profile collection
- Camera/microphone permission handling and device capability checks
- Rendering AI agent questions (text + audio playback)
- Recording candidate video/audio responses via MediaRecorder API
- Uploading response chunks to the backend
- Displaying session completion confirmation

Key screens: Language Select → Profile Form → Device Check → Interview → Completion

Tech stack: React, Tailwind CSS, MediaRecorder API, deployed as a PWA.

### 2. API Gateway

- Single HTTPS entry point for all client requests
- JWT authentication for admin routes; short-lived session tokens for candidate routes
- Rate limiting per session token to prevent replay attacks
- Routes to appropriate microservices

### 3. Interview Orchestrator Service

Manages the full lifecycle of an interview session.

REST Endpoints:
```
POST   /sessions                   — create session, return session_id + first question
GET    /sessions/{id}/question     — get next question (text + audio URL)
POST   /sessions/{id}/response     — upload response media
POST   /sessions/{id}/complete     — mark session done, trigger async processing
```

On session completion, publishes an event to trigger Assessment Engine and Integrity Service asynchronously.

### 4. STT Service

- Primary: IndicWhisper (AI4Bharat) — fine-tuned on Kannada dialects (North Karnataka, Coastal Karnataka, Old Mysore), Hindi
- Fallback: Google Cloud Speech-to-Text for Hindi and English
- Returns: transcript text, word-level confidence scores, detected language tag
- If STT confidence < 0.5, the Orchestrator prompts the candidate to repeat once

### 5. TTS Service

- Kannada: AI4Bharat IndicTTS
- Hindi / English: Google Cloud TTS
- Audio files are pre-generated and cached per question+language pair to minimise latency

### 6. Assessment Engine Service

Scores each response on three dimensions after session completion:

| Dimension | Weight | Method |
|---|---|---|
| Relevance | 40% | Cosine similarity between response embedding and reference answer embedding |
| Completeness | 35% | Keyword/concept coverage ratio against reference concept list per question |
| Communication Clarity | 25% | Fluency score derived from LLM perplexity of the transcript |

- Aggregate session score = weighted average across all responses (0–100)
- Responses with fewer than 5 words after STT → score 0, flagged as insufficient
- LLM (GPT-4o or equivalent) generates a written English summary of the session

### 7. Integrity & Duplicate Detection Service

Face validation:
- Extracts KYC frame at session start using InsightFace; requires face confidence ≥ 0.8 to proceed
- Periodic face presence checks every 30 seconds during the session
- Two consecutive checks below 0.6 → session flagged for manual verification

Audio validation:
- Analyses SNR of each response audio track
- Responses below acceptable SNR threshold are flagged
- If > 30% of responses are flagged → session classified as low-confidence

Duplicate detection:
- Generates 512-dim face embedding per session; stores in pgvector
- Similarity search against all embeddings in the same district
- Similarity > 0.92 → suspected duplicate, linked to matching session
- Same name + district + skill domain within 24 hours → duplicate attempt flag

Integrity Score Formula:
```
integrity_score = 100
  - face_absence_penalty      (20 pts per consecutive failed check pair)
  - audio_failure_penalty     (5 pts per poor-quality response, max 30)
  - duplicate_match_penalty   (60 pts if face similarity > 0.92)
  - profile_duplicate_penalty (30 pts if repeated attempt within 24h)
clamped to [0, 100]
```

### 8. Fitment Classifier Service

Applies deterministic rules to assign fitment category:

| Aggregate Score | Integrity Score | Fitment Category |
|---|---|---|
| ≥ 70 | ≥ 60 | Job-Ready |
| 40–69 | ≥ 60 | Requires Training/Upskilling |
| Any | 40–59 | Requires Manual Verification |
| Any | < 40 | Low-Confidence / Suspected Duplicate/Fraud |

Skill domain is taken from the candidate's declared domain at onboarding.

### 9. Admin Dashboard API + Web App

REST Endpoints:
```
GET  /admin/sessions              — paginated list with filters (district, domain, category, language, date)
GET  /admin/sessions/{id}         — full session detail
PUT  /admin/sessions/{id}/action  — shortlist / refer / escalate / reject
GET  /admin/stats                 — summary statistics (counts per category, domain)
```

Web App: React + Tailwind CSS, role-based access (district admin vs. state admin), server-side pagination.

---

## Data Models

### Session
```
session_id       UUID PK
candidate_name   TEXT
district         TEXT
skill_domain     ENUM(blue_collar, polytechnic, semi_skilled)
language         ENUM(kannada, hindi, english)
status           ENUM(in_progress, completed, flagged)
created_at       TIMESTAMP
completed_at     TIMESTAMP
```

### Response
```
response_id        UUID PK
session_id         UUID FK → Session
question_id        UUID FK → Question
media_url          TEXT
transcript         TEXT
stt_confidence     FLOAT
relevance_score    INT
completeness_score INT
clarity_score      INT
is_insufficient    BOOLEAN
```

### AssessmentResult
```
session_id      UUID PK FK → Session
aggregate_score INT
summary_text    TEXT
scored_at       TIMESTAMP
```

### IntegrityResult
```
session_id         UUID PK FK → Session
kyc_frame_url      TEXT
face_confidence    FLOAT
face_check_log     JSONB
audio_flags        JSONB
duplicate_match_id UUID (nullable)
integrity_score    INT
anomaly_count      INT
```

### FitmentResult
```
session_id        UUID PK FK → Session
fitment_category  ENUM(job_ready, requires_training, manual_verification, low_confidence_fraud)
skill_domain      ENUM(blue_collar, polytechnic, semi_skilled)
classified_at     TIMESTAMP
admin_action      ENUM(shortlisted, referred, escalated, rejected, pending)
```

### Question
```
question_id         UUID PK
skill_domain        ENUM
language            ENUM
question_text       TEXT
audio_url           TEXT
reference_concepts  JSONB
expected_embedding  VECTOR(1536)
```

### FaceEmbedding
```
embedding_id UUID PK
session_id   UUID FK → Session
district     TEXT
embedding    VECTOR(512)
created_at   TIMESTAMP
```

---

## Error Handling

| Scenario | Handling |
|---|---|
| Camera/mic permission denied | Block session start; show language-appropriate error message |
| STT confidence < 0.5 | Prompt candidate to repeat once; proceed regardless on second attempt |
| STT service unavailable | Retry 2x with 2s backoff; flag response as unscored if all retries fail |
| Media upload failure | Retry 3x with exponential backoff; resume from last successful response |
| Face not detected at session start | Block interview start; prompt candidate to adjust camera |
| LLM scoring timeout | Mark assessment as pending; retry async within 5 minutes |
| Duplicate embedding search failure | Log error; skip duplicate check; flag session for manual review |
| Admin concurrent action conflict | Optimistic locking on FitmentResult.admin_action; return HTTP 409 |

---

## Testing Strategy

### Unit Tests
- Assessment Engine: weighted score computation, insufficient response detection
- Fitment Classifier: all four classification rule branches
- Integrity score: penalty formula, clamping, anomaly count thresholds

### Integration Tests
- Full session flow: onboarding → interview → STT → assessment → integrity → classification
- Duplicate detection: two sessions with matching face embeddings in the same district
- Admin dashboard filters: correct session counts per filter combination

### Performance Tests
- STT latency: p95 < 5s for a 60-second Kannada audio clip
- Concurrent sessions: 500 simultaneous active sessions without degradation
- Embedding similarity search: p95 < 200ms for a district with 10,000 stored embeddings

### Multilingual / Dialect Tests
- 50 curated audio clips per dialect (North Karnataka, Coastal, Old Mysore)
- WER measurement against ground-truth transcripts
- Acceptance: WER < 25% for Kannada dialects, < 20% for Hindi and English
