const BASE = process.env.REACT_APP_API_URL || '';

export async function createSession(profile: {
  candidate_name: string;
  district: string;
  skill_domain: string;
  language: string;
}) {
  const res = await fetch(`${BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getNextQuestion(sessionId: string) {
  const res = await fetch(`${BASE}/sessions/${sessionId}/question`);
  if (!res.ok) throw new Error(await res.text());
  return res.json(); // null = done
}

export async function uploadResponse(sessionId: string, questionId: string, blob: Blob) {
  const form = new FormData();
  form.append('question_id', questionId);
  form.append('audio', blob, 'response.webm');
  const res = await fetch(`${BASE}/sessions/${sessionId}/response`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function completeSession(sessionId: string) {
  const res = await fetch(`${BASE}/sessions/${sessionId}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function adminListSessions(params: Record<string, string | number>) {
  const qs = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => [k, String(v)]))
  ).toString();
  const res = await fetch(`${BASE}/admin/sessions?${qs}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function adminGetSession(id: string) {
  const res = await fetch(`${BASE}/admin/sessions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function adminUpdateAction(id: string, action: string) {
  const res = await fetch(`${BASE}/admin/sessions/${id}/action`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function adminGetStats() {
  const res = await fetch(`${BASE}/admin/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function adminGetDistricts() {
  const res = await fetch(`${BASE}/admin/districts`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
