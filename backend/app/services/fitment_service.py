"""
Fitment Classifier — deterministic rule engine per design spec.
"""
from backend.app.models.schemas import FitmentCategory


def classify(aggregate_score: int, integrity_score: int) -> FitmentCategory:
    """
    Apply classification rules from design document.
    """
    if integrity_score < 40:
        return FitmentCategory.low_confidence_fraud
    if integrity_score < 60:
        return FitmentCategory.manual_verification
    if aggregate_score >= 70:
        return FitmentCategory.job_ready
    if aggregate_score >= 40:
        return FitmentCategory.requires_training
    return FitmentCategory.manual_verification
