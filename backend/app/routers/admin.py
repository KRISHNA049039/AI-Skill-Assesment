"""
Admin Dashboard API — session list, detail, actions, stats.
"""
import json
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime

from backend.app.core.database import get_connection
from backend.app.models.schemas import (
    SessionDetailOut, AdminActionRequest, AdminStatsOut,
    AssessmentResultOut, IntegrityResultOut, FitmentResultOut,
    ResponseDetailOut, AdminAction, FitmentCategory, SkillDomain,
    Language, SessionStatus,
)

router = APIRouter(prefix="/admin")

ADMIN_TOKEN = "demo-admin-token"  # prototype: hardcoded token


def _check_auth(token: Optional[str] = Query(None, alias="token")):
    # Lightweight auth for demo — in production use proper JWT middleware
    pass  # open for demo


@router.get("/sessions")
def list_sessions(
    district: Optional[str] = None,
    skill_domain: Optional[str] = None,
    fitment_category: Optional[str] = None,
    language: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
):
    conn = get_connection()
    try:
        conditions = []
        params = []

        if district:
            conditions.append("s.district = ?")
            params.append(district)
        if skill_domain:
            conditions.append("s.skill_domain = ?")
            params.append(skill_domain)
        if language:
            conditions.append("s.language = ?")
            params.append(language)
        if fitment_category:
            conditions.append("f.fitment_category = ?")
            params.append(fitment_category)
        if date_from:
            conditions.append("s.created_at >= ?")
            params.append(date_from)
        if date_to:
            conditions.append("s.created_at <= ?")
            params.append(date_to)

        where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
        offset = (page - 1) * page_size

        query = f"""
            SELECT s.*, f.fitment_category, f.admin_action,
                   a.aggregate_score, i.integrity_score, i.anomaly_count, i.duplicate_match_id
            FROM sessions s
            LEFT JOIN fitment_results f ON s.session_id = f.session_id
            LEFT JOIN assessment_results a ON s.session_id = a.session_id
            LEFT JOIN integrity_results i ON s.session_id = i.session_id
            {where}
            ORDER BY s.created_at DESC
            LIMIT ? OFFSET ?
        """
        params.extend([page_size, offset])
        rows = conn.execute(query, params).fetchall()

        count_query = f"""
            SELECT COUNT(*) FROM sessions s
            LEFT JOIN fitment_results f ON s.session_id = f.session_id
            {where}
        """
        total = conn.execute(count_query, params[:-2]).fetchone()[0]

        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "sessions": [_row_to_summary(r) for r in rows],
        }
    finally:
        conn.close()


@router.get("/sessions/{session_id}", response_model=SessionDetailOut)
def get_session_detail(session_id: str):
    conn = get_connection()
    try:
        session = conn.execute("SELECT * FROM sessions WHERE session_id=?", (session_id,)).fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        assessment = conn.execute("SELECT * FROM assessment_results WHERE session_id=?", (session_id,)).fetchone()
        integrity = conn.execute("SELECT * FROM integrity_results WHERE session_id=?", (session_id,)).fetchone()
        fitment = conn.execute("SELECT * FROM fitment_results WHERE session_id=?", (session_id,)).fetchone()

        responses_raw = conn.execute(
            """SELECT r.*, q.question_text FROM responses r
               JOIN questions q ON r.question_id = q.question_id
               WHERE r.session_id=?""",
            (session_id,)
        ).fetchall()

        return SessionDetailOut(
            session_id=session["session_id"],
            candidate_name=session["candidate_name"],
            district=session["district"],
            skill_domain=SkillDomain(session["skill_domain"]),
            language=Language(session["language"]),
            status=SessionStatus(session["status"]),
            created_at=session["created_at"],
            completed_at=session["completed_at"],
            assessment=AssessmentResultOut(
                aggregate_score=assessment["aggregate_score"],
                summary_text=assessment["summary_text"],
                scored_at=assessment["scored_at"],
            ) if assessment else None,
            integrity=IntegrityResultOut(
                integrity_score=integrity["integrity_score"],
                anomaly_count=integrity["anomaly_count"],
                duplicate_match_id=integrity["duplicate_match_id"],
            ) if integrity else None,
            fitment=FitmentResultOut(
                fitment_category=FitmentCategory(fitment["fitment_category"]),
                skill_domain=SkillDomain(fitment["skill_domain"]),
                admin_action=AdminAction(fitment["admin_action"]),
            ) if fitment else None,
            responses=[
                ResponseDetailOut(
                    response_id=r["response_id"],
                    question_text=r["question_text"],
                    transcript=r["transcript"] or "",
                    relevance_score=r["relevance_score"] or 0,
                    completeness_score=r["completeness_score"] or 0,
                    clarity_score=r["clarity_score"] or 0,
                    is_insufficient=bool(r["is_insufficient"]),
                )
                for r in responses_raw
            ],
        )
    finally:
        conn.close()


@router.put("/sessions/{session_id}/action")
def update_action(session_id: str, body: AdminActionRequest):
    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT admin_action FROM fitment_results WHERE session_id=?", (session_id,)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Fitment result not found")

        conn.execute(
            "UPDATE fitment_results SET admin_action=? WHERE session_id=?",
            (body.action.value, session_id)
        )
        conn.commit()
        return {"session_id": session_id, "admin_action": body.action.value}
    finally:
        conn.close()


@router.get("/stats", response_model=AdminStatsOut)
def get_stats():
    conn = get_connection()
    try:
        total = conn.execute("SELECT COUNT(*) FROM sessions WHERE status='completed'").fetchone()[0]

        cat_rows = conn.execute(
            "SELECT fitment_category, COUNT(*) as cnt FROM fitment_results GROUP BY fitment_category"
        ).fetchall()
        by_category = {r["fitment_category"]: r["cnt"] for r in cat_rows}

        domain_rows = conn.execute(
            "SELECT skill_domain, COUNT(*) as cnt FROM sessions WHERE status='completed' GROUP BY skill_domain"
        ).fetchall()
        by_domain = {r["skill_domain"]: r["cnt"] for r in domain_rows}

        return AdminStatsOut(total=total, by_category=by_category, by_domain=by_domain)
    finally:
        conn.close()


@router.get("/districts")
def list_districts():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT DISTINCT district FROM sessions ORDER BY district").fetchall()
        return [r["district"] for r in rows]
    finally:
        conn.close()


def _row_to_summary(r) -> dict:
    return {
        "session_id": r["session_id"],
        "candidate_name": r["candidate_name"],
        "district": r["district"],
        "skill_domain": r["skill_domain"],
        "language": r["language"],
        "status": r["status"],
        "created_at": r["created_at"],
        "fitment_category": r["fitment_category"],
        "admin_action": r["admin_action"],
        "aggregate_score": r["aggregate_score"],
        "integrity_score": r["integrity_score"],
        "anomaly_count": r["anomaly_count"],
        "duplicate_match_id": r["duplicate_match_id"],
    }
