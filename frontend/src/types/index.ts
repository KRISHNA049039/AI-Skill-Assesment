export type Language = 'kannada' | 'hindi' | 'english';
export type SkillDomain = 'blue_collar' | 'polytechnic' | 'semi_skilled';
export type SessionStatus = 'in_progress' | 'completed' | 'flagged';
export type FitmentCategory = 'job_ready' | 'requires_training' | 'manual_verification' | 'low_confidence_fraud';
export type AdminAction = 'shortlisted' | 'referred' | 'escalated' | 'rejected' | 'pending';

export interface CandidateProfile {
  name: string;
  district: string;
  skill_domain: SkillDomain;
  language: Language;
}

export interface Question {
  question_id: string;
  question_text: string;
  audio_url?: string;
  question_number: number;
  total_questions: number;
}

export interface SessionCreateResponse {
  session_id: string;
  question: Question;
}

export interface ResponseUploadResult {
  response_id: string;
  transcript: string;
  stt_confidence: number;
  retry_prompt: boolean;
}

export interface AssessmentResult {
  aggregate_score: number;
  summary_text: string;
  scored_at: string;
}

export interface IntegrityResult {
  integrity_score: number;
  anomaly_count: number;
  duplicate_match_id?: string;
}

export interface FitmentResult {
  fitment_category: FitmentCategory;
  skill_domain: SkillDomain;
  admin_action: AdminAction;
}

export interface SessionDetail {
  session_id: string;
  candidate_name: string;
  district: string;
  skill_domain: SkillDomain;
  language: Language;
  status: SessionStatus;
  created_at: string;
  completed_at?: string;
  assessment?: AssessmentResult;
  integrity?: IntegrityResult;
  fitment?: FitmentResult;
  responses?: ResponseDetail[];
}

export interface ResponseDetail {
  response_id: string;
  question_text: string;
  transcript: string;
  relevance_score: number;
  completeness_score: number;
  clarity_score: number;
  is_insufficient: boolean;
}

export interface AdminStats {
  total: number;
  by_category: Record<FitmentCategory, number>;
  by_domain: Record<SkillDomain, number>;
}
