"""
Integrity & Duplicate Detection Service.
Face detection, embedding generation, duplicate search, audio SNR analysis.
Falls back to simulated checks when CV models are unavailable.
"""
import json
import random
import hashlib
from typing import Optional, List, Tuple
from datetime import datetime, timezone


def extract_kyc_frame(video_path: str) -> Tuple[float, str]:
    """
    Extract first frame, detect face, return (confidence, frame_url).
    Simulated for prototype.
    """
    # In production: use OpenCV + InsightFace
    confidence = round(random.uniform(0.82, 0.98), 2)
    frame_url = f"/media/kyc/{hashlib.md5(video_path.encode()).hexdigest()}.jpg"
    return confidence, frame_url


def generate_face_embedding(frame_url: str) -> List[float]:
    """
    Generate 512-dim face embedding. Simulated for prototype.
    """
    # In production: InsightFace ArcFace model
    random.seed(frame_url)
    embedding = [random.gauss(0, 1) for _ in range(512)]
    return embedding


def find_duplicate(embedding: List[float], district: str, conn) -> Optional[str]:
    """
    Search for similar embeddings in the same district.
    Returns session_id if similarity > 0.92, else None.
    """
    cur = conn.cursor()
    cur.execute(
        "SELECT session_id, embedding FROM face_embeddings WHERE district = ?",
        (district,)
    )
    rows = cur.fetchall()
    for row in rows:
        existing_emb = json.loads(row["embedding"])
        similarity = _cosine_similarity(embedding, existing_emb)
        if similarity > 0.92:
            return row["session_id"]
    return None


def check_profile_duplicate(name: str, district: str, skill_domain: str, conn) -> bool:
    """
    Check if same name+district+domain exists within 24 hours.
    """
    cur = conn.cursor()
    cur.execute(
        """
        SELECT COUNT(*) FROM sessions
        WHERE candidate_name = ? AND district = ? AND skill_domain = ?
        AND datetime(created_at) > datetime('now', '-1 day')
        """,
        (name, district, skill_domain)
    )
    count = cur.fetchone()[0]
    return count > 1


def analyse_audio_snr(audio_path: str) -> float:
    """
    Compute SNR in dB. Simulated for prototype.
    """
    # In production: librosa or pydub
    return round(random.uniform(12.0, 28.0), 1)


def compute_integrity_score(
    face_checks: List[dict],
    audio_flags: List[dict],
    duplicate_match_id: Optional[str],
    profile_duplicate: bool,
) -> Tuple[int, int]:
    """
    Returns (integrity_score, anomaly_count).
    """
    score = 100
    anomalies = 0

    # Face absence penalty
    consecutive_fails = 0
    for check in face_checks:
        if check["confidence"] < 0.6:
            consecutive_fails += 1
            if consecutive_fails >= 2:
                score -= 20
                anomalies += 1
                consecutive_fails = 0
        else:
            consecutive_fails = 0

    # Audio failure penalty
    poor_audio_count = sum(1 for f in audio_flags if f.get("flagged", False))
    if len(audio_flags) > 0 and poor_audio_count / len(audio_flags) > 0.3:
        score -= 30
        anomalies += 1

    # Duplicate match penalty
    if duplicate_match_id:
        score -= 60
        anomalies += 1

    # Profile duplicate penalty
    if profile_duplicate:
        score -= 30
        anomalies += 1

    return max(0, min(100, score)), anomalies


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = sum(x * x for x in a) ** 0.5
    norm_b = sum(y * y for y in b) ** 0.5
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)
