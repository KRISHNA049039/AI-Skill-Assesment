"""
Interview Orchestrator — session lifecycle endpoints.
"""
import uuid
import json
import os
import shutil
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends

from backend.app.core.database import get_connection
from backend.app.models.schemas import (
    SessionCreateRequest, SessionCreateResponse, QuestionOut,
    ResponseUploadResult,
)
from backend.app.services import stt_service, tts_service, assessment_service, integrity_service, fitment_service

router = APIRouter()

MEDIA_DIR = os.environ.get("MEDIA_DIR", "media")
os.makedirs(MEDIA_DIR, exist_ok=True)


@router.post("/sessions", response_model=SessionCreateResponse)
def create_session(body: SessionCreateRequest):
    conn = get_connection()
    try:
        session_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        conn.execute(
            "INSERT INTO sessions (session_id, candidate_name, district, skill_domain, language, status, created_at) VALUES (?,?,?,?,?,?,?)",
            (session_id, body.candidate_name, body.district, body.skill_domain.value, body.language.value, "in_progress", now)
        )
        conn.commit()

        question = _get_next_question(conn, session_id, body.skill_domain.value, body.language.value)
        if not question:
            raise HTTPException(status_code=404, detail="No questions found for this skill domain and language")

        tts_meta = tts_service.get_question_audio(question["question_text"], body.language.value)

        return SessionCreateResponse(
            session_id=session_id,
            question=QuestionOut(
                question_id=question["question_id"],
                question_text=question["question_text"],
                audio_url=tts_meta.get("audio_url"),
                question_number=1,
                total_questions=_count_questions(conn, body.skill_domain.value, body.language.value),
            )
        )
    finally:
        conn.close()


@router.get("/sessions/{session_id}/question", response_model=Optional[QuestionOut])
def get_next_question(session_id: str):
    conn = get_connection()
    try:
        session = _get_session(conn, session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        if session["status"] != "in_progress":
            raise HTTPException(status_code=400, detail="Session is not in progress")

        question = _get_next_question(conn, session_id, session["skill_domain"], session["language"])
        if not question:
            return None  # 200 with null = all questions answered

        answered_count = _count_responses(conn, session_id)
        total = _count_questions(conn, session["skill_domain"], session["language"])
        tts_meta = tts_service.get_question_audio(question["question_text"], session["language"])

        return QuestionOut(
            question_id=question["question_id"],
            question_text=question["question_text"],
            audio_url=tts_meta.get("audio_url"),
            question_number=answered_count + 1,
            total_questions=total,
        )
    finally:
        conn.close()


@router.post("/sessions/{session_id}/response", response_model=ResponseUploadResult)
async def upload_response(
    session_id: str,
    question_id: str = Form(...),
    audio: UploadFile = File(...),
):
    conn = get_connection()
    try:
        session = _get_session(conn, session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        # Save media file
        response_id = str(uuid.uuid4())
        ext = os.path.splitext(audio.filename or "audio.webm")[1] or ".webm"
        media_path = os.path.join(MEDIA_DIR, f"{response_id}{ext}")
        with open(media_path, "wb") as f:
            shutil.copyfileobj(audio.file, f)

        # STT
        stt_result = stt_service.transcribe(media_path, session["language"])

        conn.execute(
            """INSERT INTO responses
               (response_id, session_id, question_id, media_url, transcript, stt_confidence,
                relevance_score, completeness_score, clarity_score, is_insufficient)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (response_id, session_id, question_id, media_path,
             stt_result.transcript, stt_result.confidence, 0, 0, 0, 0)
        )
        conn.commit()

        retry_prompt = stt_result.confidence < 0.5

        return ResponseUploadResult(
            response_id=response_id,
            transcript=stt_result.transcript,
            stt_confidence=stt_result.confidence,
            retry_prompt=retry_prompt,
        )
    finally:
        conn.close()


@router.post("/sessions/{session_id}/complete")
def complete_session(session_id: str):
    conn = get_connection()
    try:
        session = _get_session(conn, session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "UPDATE sessions SET status='completed', completed_at=? WHERE session_id=?",
            (now, session_id)
        )
        conn.commit()

        # Run assessment + integrity + fitment synchronously for prototype
        _run_post_processing(conn, session_id, dict(session))
        conn.commit()

        return {"status": "completed", "session_id": session_id}
    finally:
        conn.close()


# --- Internal helpers ---

def _get_session(conn, session_id: str):
    cur = conn.execute("SELECT * FROM sessions WHERE session_id=?", (session_id,))
    return cur.fetchone()


def _get_next_question(conn, session_id: str, skill_domain: str, language: str):
    """Return next unanswered question for this session."""
    cur = conn.execute(
        """SELECT q.* FROM questions q
           WHERE q.skill_domain=? AND q.language=?
           AND q.question_id NOT IN (
               SELECT r.question_id FROM responses r WHERE r.session_id=?
           )
           LIMIT 1""",
        (skill_domain, language, session_id)
    )
    return cur.fetchone()


def _count_questions(conn, skill_domain: str, language: str) -> int:
    cur = conn.execute(
        "SELECT COUNT(*) FROM questions WHERE skill_domain=? AND language=?",
        (skill_domain, language)
    )
    return cur.fetchone()[0]


def _count_responses(conn, session_id: str) -> int:
    cur = conn.execute("SELECT COUNT(*) FROM responses WHERE session_id=?", (session_id,))
    return cur.fetchone()[0]


def _run_post_processing(conn, session_id: str, session: dict):
    """Assessment + Integrity + Fitment pipeline."""
    # 1. Score responses
    cur = conn.execute(
        "SELECT r.*, q.reference_concepts, q.question_text FROM responses r JOIN questions q ON r.question_id=q.question_id WHERE r.session_id=?",
        (session_id,)
    )
    responses = [dict(r) for r in cur.fetchall()]

    scored = []
    for r in responses:
        concepts = json.loads(r.get("reference_concepts") or "[]")
        scores = assessment_service.score_response(r["transcript"] or "", concepts)
        conn.execute(
            "UPDATE responses SET relevance_score=?, completeness_score=?, clarity_score=?, is_insufficient=? WHERE response_id=?",
            (scores["relevance"], scores["completeness"], scores["clarity"],
             1 if scores["is_insufficient"] else 0, r["response_id"])
        )
        scored.append(scores)

    aggregate = assessment_service.compute_aggregate(scored)
    summary = assessment_service.generate_summary(session["candidate_name"], responses, aggregate)
    now = datetime.now(timezone.utc).isoformat()

    conn.execute(
        "INSERT OR REPLACE INTO assessment_results (session_id, aggregate_score, summary_text, scored_at) VALUES (?,?,?,?)",
        (session_id, aggregate, summary, now)
    )

    # 2. Integrity checks
    face_conf, kyc_url = integrity_service.extract_kyc_frame(f"media/{session_id}_kyc.jpg")
    embedding = integrity_service.generate_face_embedding(kyc_url)

    # Store embedding
    emb_id = str(uuid.uuid4())
    conn.execute(
        "INSERT INTO face_embeddings (embedding_id, session_id, district, embedding, created_at) VALUES (?,?,?,?,?)",
        (emb_id, session_id, session["district"], json.dumps(embedding), now)
    )

    dup_match = integrity_service.find_duplicate(embedding, session["district"], conn)
    profile_dup = integrity_service.check_profile_duplicate(
        session["candidate_name"], session["district"], session["skill_domain"], conn
    )

    face_checks = [{"confidence": face_conf}]
    audio_flags = [
        {"response_id": r["response_id"], "snr_db": integrity_service.analyse_audio_snr(r.get("media_url", "")), "flagged": False}
        for r in responses
    ]

    integrity_score, anomaly_count = integrity_service.compute_integrity_score(
        face_checks, audio_flags, dup_match, profile_dup
    )

    conn.execute(
        """INSERT OR REPLACE INTO integrity_results
           (session_id, kyc_frame_url, face_confidence, face_check_log, audio_flags,
            duplicate_match_id, integrity_score, anomaly_count)
           VALUES (?,?,?,?,?,?,?,?)""",
        (session_id, kyc_url, face_conf, json.dumps(face_checks),
         json.dumps(audio_flags), dup_match, integrity_score, anomaly_count)
    )

    # 3. Fitment classification
    category = fitment_service.classify(aggregate, integrity_score)
    conn.execute(
        "INSERT OR REPLACE INTO fitment_results (session_id, fitment_category, skill_domain, classified_at, admin_action) VALUES (?,?,?,?,?)",
        (session_id, category.value, session["skill_domain"], now, "pending")
    )
