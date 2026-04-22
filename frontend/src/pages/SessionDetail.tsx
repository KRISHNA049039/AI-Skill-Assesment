import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminGetSession, adminUpdateAction } from '../api';

const CATEGORY_COLORS: Record<string, string> = {
  job_ready: 'bg-green-100 text-green-800',
  requires_training: 'bg-yellow-100 text-yellow-800',
  manual_verification: 'bg-blue-100 text-blue-800',
  low_confidence_fraud: 'bg-red-100 text-red-800',
};

const CATEGORY_LABELS: Record<string, string> = {
  job_ready: 'Job Ready',
  requires_training: 'Needs Training',
  manual_verification: 'Manual Review',
  low_confidence_fraud: '⚠️ Fraud/Duplicate',
};

const ACTIONS = [
  { value: 'shortlisted', label: 'Shortlist', color: 'bg-green-600 hover:bg-green-700' },
  { value: 'referred', label: 'Refer to Training', color: 'bg-yellow-500 hover:bg-yellow-600' },
  { value: 'escalated', label: 'Escalate', color: 'bg-blue-600 hover:bg-blue-700' },
  { value: 'rejected', label: 'Reject', color: 'bg-red-600 hover:bg-red-700' },
];

export default function SessionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (!id) return;
    adminGetSession(id)
      .then(setSession)
      .catch(() => navigate('/admin/dashboard'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  async function takeAction(action: string) {
    if (!id) return;
    try {
      await adminUpdateAction(id, action);
      setSession((s: any) => ({ ...s, fitment: { ...s.fitment, admin_action: action } }));
      setActionMsg(`Marked as ${action}`);
      setTimeout(() => setActionMsg(''), 3000);
    } catch (e: any) {
      if (e.message?.includes('409')) {
        setActionMsg('Conflict: another admin updated this record.');
      } else {
        setActionMsg('Failed to update action.');
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!session) return null;

  const { assessment, integrity, fitment, responses } = session;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-blue-900 text-white px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/admin/dashboard')} className="text-blue-200 hover:text-white text-sm">
          ← Back
        </button>
        <div>
          <h1 className="text-xl font-bold">{session.candidate_name}</h1>
          <p className="text-blue-200 text-sm">{session.district} · {session.skill_domain} · {session.language}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">

        {/* Scores summary */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm text-center">
            <p className="text-3xl font-bold text-gray-800">{assessment?.aggregate_score ?? '—'}</p>
            <p className="text-gray-500 text-sm mt-1">Assessment Score</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm text-center">
            <p className="text-3xl font-bold text-gray-800">{integrity?.integrity_score ?? '—'}</p>
            <p className="text-gray-500 text-sm mt-1">Integrity Score</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm text-center">
            {fitment?.fitment_category ? (
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${CATEGORY_COLORS[fitment.fitment_category]}`}>
                {CATEGORY_LABELS[fitment.fitment_category]}
              </span>
            ) : <p className="text-gray-400">—</p>}
            <p className="text-gray-500 text-sm mt-2">Fitment</p>
          </div>
        </div>

        {/* Duplicate warning */}
        {integrity?.duplicate_match_id && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <span className="text-red-500 text-xl">⚠️</span>
            <div>
              <p className="text-red-700 font-medium">Suspected Duplicate Detected</p>
              <p className="text-red-600 text-sm mt-1">
                Matches session: <span className="font-mono">{integrity.duplicate_match_id}</span>
              </p>
              <button
                onClick={() => navigate(`/admin/sessions/${integrity.duplicate_match_id}`)}
                className="text-red-600 underline text-sm mt-1"
              >
                View linked session →
              </button>
            </div>
          </div>
        )}

        {/* Summary */}
        {assessment?.summary_text && (
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm font-medium text-gray-700 mb-2">AI Assessment Summary</p>
            <p className="text-gray-600 text-sm leading-relaxed">{assessment.summary_text}</p>
          </div>
        )}

        {/* Per-question responses */}
        {responses && responses.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-700">Interview Responses</p>
            </div>
            <div className="divide-y divide-gray-100">
              {responses.map((r: any, i: number) => (
                <div key={r.response_id} className="px-4 py-4">
                  <p className="text-xs text-gray-400 mb-1">Q{i + 1}</p>
                  <p className="text-gray-700 text-sm font-medium mb-2">{r.question_text}</p>
                  <p className="text-gray-600 text-sm italic mb-3">
                    {r.is_insufficient
                      ? <span className="text-red-500">⚠ Insufficient response</span>
                      : `"${r.transcript}"`}
                  </p>
                  <div className="flex gap-4 text-xs text-gray-500">
                    <span>Relevance: <strong>{r.relevance_score}</strong></span>
                    <span>Completeness: <strong>{r.completeness_score}</strong></span>
                    <span>Clarity: <strong>{r.clarity_score}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Admin action panel */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <p className="text-sm font-medium text-gray-700 mb-3">
            Admin Action
            {fitment?.admin_action && fitment.admin_action !== 'pending' && (
              <span className="ml-2 text-gray-400 font-normal capitalize">— currently: {fitment.admin_action}</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {ACTIONS.map(a => (
              <button
                key={a.value}
                onClick={() => takeAction(a.value)}
                className={`${a.color} text-white text-sm px-4 py-2 rounded-lg transition-colors ${fitment?.admin_action === a.value ? 'ring-2 ring-offset-1 ring-gray-400' : ''}`}
              >
                {a.label}
              </button>
            ))}
          </div>
          {actionMsg && <p className="text-sm text-gray-600 mt-2">{actionMsg}</p>}
        </div>

      </div>
    </div>
  );
}
