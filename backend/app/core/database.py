"""
SQLite-based database for prototype (zero-setup for demo).
Schema mirrors the PostgreSQL + pgvector design; face embeddings stored as JSON blobs.
"""
import sqlite3
import os
from pathlib import Path

DB_PATH = os.environ.get("DB_PATH", "skillfit.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript("""
    CREATE TABLE IF NOT EXISTS questions (
        question_id     TEXT PRIMARY KEY,
        skill_domain    TEXT NOT NULL,
        language        TEXT NOT NULL,
        question_text   TEXT NOT NULL,
        audio_url       TEXT,
        reference_concepts TEXT,   -- JSON array of keywords
        expected_embedding TEXT    -- JSON array of floats (stub)
    );

    CREATE TABLE IF NOT EXISTS sessions (
        session_id      TEXT PRIMARY KEY,
        candidate_name  TEXT NOT NULL,
        district        TEXT NOT NULL,
        skill_domain    TEXT NOT NULL,
        language        TEXT NOT NULL,
        status          TEXT NOT NULL DEFAULT 'in_progress',
        created_at      TEXT NOT NULL,
        completed_at    TEXT
    );

    CREATE TABLE IF NOT EXISTS responses (
        response_id         TEXT PRIMARY KEY,
        session_id          TEXT NOT NULL REFERENCES sessions(session_id),
        question_id         TEXT NOT NULL REFERENCES questions(question_id),
        media_url           TEXT,
        transcript          TEXT,
        stt_confidence      REAL,
        relevance_score     INTEGER,
        completeness_score  INTEGER,
        clarity_score       INTEGER,
        is_insufficient     INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS assessment_results (
        session_id      TEXT PRIMARY KEY REFERENCES sessions(session_id),
        aggregate_score INTEGER,
        summary_text    TEXT,
        scored_at       TEXT
    );

    CREATE TABLE IF NOT EXISTS integrity_results (
        session_id          TEXT PRIMARY KEY REFERENCES sessions(session_id),
        kyc_frame_url       TEXT,
        face_confidence     REAL,
        face_check_log      TEXT,  -- JSON
        audio_flags         TEXT,  -- JSON
        duplicate_match_id  TEXT,
        integrity_score     INTEGER,
        anomaly_count       INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS fitment_results (
        session_id          TEXT PRIMARY KEY REFERENCES sessions(session_id),
        fitment_category    TEXT,
        skill_domain        TEXT,
        classified_at       TEXT,
        admin_action        TEXT DEFAULT 'pending'
    );

    CREATE TABLE IF NOT EXISTS face_embeddings (
        embedding_id    TEXT PRIMARY KEY,
        session_id      TEXT NOT NULL REFERENCES sessions(session_id),
        district        TEXT NOT NULL,
        embedding       TEXT NOT NULL,  -- JSON array
        created_at      TEXT NOT NULL
    );
    """)

    conn.commit()
    _seed_questions(cur, conn)
    conn.close()


def _seed_questions(cur, conn):
    cur.execute("SELECT COUNT(*) FROM questions")
    if cur.fetchone()[0] > 0:
        return

    import json, uuid

    questions = [
        # Blue collar - Kannada
        ("blue_collar", "kannada", "ನಿಮ್ಮ ಕೆಲಸದ ಅನುಭವದ ಬಗ್ಗೆ ಹೇಳಿ", ["experience", "work", "years", "job"]),
        ("blue_collar", "kannada", "ನೀವು ಯಾವ ಉಪಕರಣಗಳನ್ನು ಬಳಸಬಲ್ಲಿರಿ?", ["tools", "equipment", "machine", "operate"]),
        ("blue_collar", "kannada", "ನೀವು ತಂಡದಲ್ಲಿ ಕೆಲಸ ಮಾಡಬಲ್ಲಿರಾ?", ["team", "work", "together", "cooperate"]),
        # Blue collar - Hindi
        ("blue_collar", "hindi", "अपने काम के अनुभव के बारे में बताएं", ["experience", "work", "years", "job"]),
        ("blue_collar", "hindi", "आप कौन से उपकरण चला सकते हैं?", ["tools", "equipment", "machine", "operate"]),
        ("blue_collar", "hindi", "क्या आप टीम में काम कर सकते हैं?", ["team", "work", "together", "cooperate"]),
        # Blue collar - English
        ("blue_collar", "english", "Tell me about your work experience.", ["experience", "work", "years", "job"]),
        ("blue_collar", "english", "What tools or equipment can you operate?", ["tools", "equipment", "machine", "operate"]),
        ("blue_collar", "english", "Can you describe a time you worked in a team?", ["team", "work", "together", "cooperate"]),
        # Polytechnic - English
        ("polytechnic", "english", "What technical skills do you have from your polytechnic training?", ["technical", "skills", "diploma", "training"]),
        ("polytechnic", "english", "Describe a project you completed during your course.", ["project", "completed", "course", "design"]),
        ("polytechnic", "english", "How do you troubleshoot a technical problem?", ["troubleshoot", "problem", "diagnose", "fix"]),
        # Polytechnic - Kannada
        ("polytechnic", "kannada", "ನಿಮ್ಮ ತಾಂತ್ರಿಕ ಕೌಶಲ್ಯಗಳ ಬಗ್ಗೆ ಹೇಳಿ", ["technical", "skills", "diploma", "training"]),
        ("polytechnic", "kannada", "ನೀವು ಮಾಡಿದ ಯಾವುದಾದರೂ ಪ್ರಾಜೆಕ್ಟ್ ವಿವರಿಸಿ", ["project", "completed", "course", "design"]),
        # Semi-skilled - English
        ("semi_skilled", "english", "What kind of work have you done before?", ["work", "done", "before", "experience"]),
        ("semi_skilled", "english", "Are you comfortable learning new tasks on the job?", ["learn", "new", "tasks", "comfortable"]),
        ("semi_skilled", "english", "How do you handle a difficult situation at work?", ["difficult", "situation", "handle", "work"]),
        # Semi-skilled - Kannada
        ("semi_skilled", "kannada", "ನೀವು ಮೊದಲು ಯಾವ ಕೆಲಸ ಮಾಡಿದ್ದೀರಿ?", ["work", "done", "before", "experience"]),
        ("semi_skilled", "kannada", "ಹೊಸ ಕೆಲಸ ಕಲಿಯಲು ನಿಮಗೆ ಆಸಕ್ತಿ ಇದೆಯೇ?", ["learn", "new", "tasks", "comfortable"]),
    ]

    for domain, lang, text, concepts in questions:
        cur.execute(
            "INSERT INTO questions (question_id, skill_domain, language, question_text, reference_concepts) VALUES (?,?,?,?,?)",
            (str(uuid.uuid4()), domain, lang, text, json.dumps(concepts))
        )
    conn.commit()
