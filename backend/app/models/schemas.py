from pydantic import BaseModel
from typing import Optional, List, Any
from enum import Enum
from datetime import datetime


class Language(str, Enum):
    kannada = "kannada"
    hindi = "hindi"
    english = "english"


class SkillDomain(str, Enum):
    blue_collar = "blue_collar"
    polytechnic = "polytechnic"
    semi_skilled = "semi_skilled"


class SessionStatus(str, Enum):
    in_progress = "in_progress"
    completed = "completed"
    flagged = "flagged"


class FitmentCategory(str, Enum):
    job_ready = "job_ready"
    requires_training = "requires_training"
    manual_verification = "manual_verification"
    low_confidence_fraud = "low_confidence_fraud"


class AdminAction(str, Enum):
    shortlisted = "shortlisted"
    referred = "referred"
    escalated = "escalated"
    rejected = "rejected"
    pending = "pending"


# --- Request schemas ---

class SessionCreateRequest(BaseModel):
    candidate_name: str
    district: str
    skill_domain: SkillDomain
    language: Language


class AdminActionRequest(BaseModel):
    action: AdminAction


# --- Response schemas ---

class QuestionOut(BaseModel):
    question_id: str
    question_text: str
    audio_url: Optional[str]
    question_number: int
    total_questions: int


class SessionCreateResponse(BaseModel):
    session_id: str
    question: QuestionOut


class ResponseUploadResult(BaseModel):
    response_id: str
    transcript: str
    stt_confidence: float
    retry_prompt: bool


class AssessmentResultOut(BaseModel):
    aggregate_score: int
    summary_text: str
    scored_at: str


class IntegrityResultOut(BaseModel):
    integrity_score: int
    anomaly_count: int
    duplicate_match_id: Optional[str]


class FitmentResultOut(BaseModel):
    fitment_category: FitmentCategory
    skill_domain: SkillDomain
    admin_action: AdminAction


class ResponseDetailOut(BaseModel):
    response_id: str
    question_text: str
    transcript: str
    relevance_score: int
    completeness_score: int
    clarity_score: int
    is_insufficient: bool


class SessionDetailOut(BaseModel):
    session_id: str
    candidate_name: str
    district: str
    skill_domain: SkillDomain
    language: Language
    status: SessionStatus
    created_at: str
    completed_at: Optional[str]
    assessment: Optional[AssessmentResultOut]
    integrity: Optional[IntegrityResultOut]
    fitment: Optional[FitmentResultOut]
    responses: Optional[List[ResponseDetailOut]]


class AdminStatsOut(BaseModel):
    total: int
    by_category: dict
    by_domain: dict
