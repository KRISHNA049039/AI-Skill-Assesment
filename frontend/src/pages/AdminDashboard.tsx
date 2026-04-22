import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminListSessions, adminGetStats, adminGetDistricts } from '../api';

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

const DOMAIN_LABELS: Record<string, string> = {
  blue_collar: 'Blue Collar',
  polytechnic: 'Polytechnic',
  semi_skilled: 'Semi-Skilled',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [districts, setDistricts] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    district: '', skill_domain: '', fitment_category: '', language: '',
  });

  const load = useCallback(async () => {
    const params: any = { page, page_size: 15, ...filters };
    const data = await adminListSessions(params);
    setSessions(data.sessions);
    setTotal(data.total);
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    adminGetStats().then(setStats).catch(() => {});
    adminGetDistricts().then(setDistricts).catch(() => {});
    const interval = setInterval(() => adminGetStats().then(setStats).catch(() => {}), 60000);
    return () => clearInterval(interval);
  }, []);

  function setFilter(key: string, val: string) {
    setFilters(f => ({ ...f, [key]: val }));
    setPage(1);
  }

  const totalPages = Math.ceil(total / 15);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">AI SkillFit Dashboard</h1>
          <p className="text-blue-200 text-sm">Karnataka EDCS — Workforce Assessment</p>
        </div>
        <button
          onClick={() => { sessionStorage.clear(); navigate('/admin'); }}
          className="text-blue-200 hover:text-white text-sm"
        >
          Logout
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats panel */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <p className="text-3xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-gray-500 text-sm mt-1">Total Assessed</p>
            </div>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <div key={key} className="bg-white rounded-xl p-4 shadow-sm text-center">
                <p className="text-3xl font-bold text-gray-800">{stats.by_category?.[key] ?? 0}</p>
                <p className="text-gray-500 text-sm mt-1">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-4 flex flex-wrap gap-3">
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.district}
            onChange={e => setFilter('district', e.target.value)}
          >
            <option value="">All Districts</option>
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.skill_domain}
            onChange={e => setFilter('skill_domain', e.target.value)}
          >
            <option value="">All Domains</option>
            {Object.entries(DOMAIN_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>

          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.fitment_category}
            onChange={e => setFilter('fitment_category', e.target.value)}
          >
            <option value="">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>

          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.language}
            onChange={e => setFilter('language', e.target.value)}
          >
            <option value="">All Languages</option>
            <option value="kannada">Kannada</option>
            <option value="hindi">Hindi</option>
            <option value="english">English</option>
          </select>

          <button
            onClick={() => { setFilters({ district: '', skill_domain: '', fitment_category: '', language: '' }); setPage(1); }}
            className="text-sm text-gray-500 hover:text-gray-700 px-2"
          >
            Clear
          </button>
        </div>

        {/* Session table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Candidate</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">District</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Domain</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Score</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Integrity</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Fitment</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Action</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-gray-400 py-10">No sessions found</td>
                </tr>
              )}
              {sessions.map(s => (
                <tr
                  key={s.session_id}
                  className={`hover:bg-gray-50 cursor-pointer ${s.fitment_category === 'low_confidence_fraud' ? 'bg-red-50' : ''}`}
                  onClick={() => navigate(`/admin/sessions/${s.session_id}`)}
                >
                  <td className="px-4 py-3 font-medium text-gray-800">{s.candidate_name}</td>
                  <td className="px-4 py-3 text-gray-600">{s.district}</td>
                  <td className="px-4 py-3 text-gray-600">{DOMAIN_LABELS[s.skill_domain] ?? s.skill_domain}</td>
                  <td className="px-4 py-3 text-gray-700">{s.aggregate_score ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{s.integrity_score ?? '—'}</td>
                  <td className="px-4 py-3">
                    {s.fitment_category ? (
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${CATEGORY_COLORS[s.fitment_category]}`}>
                        {CATEGORY_LABELS[s.fitment_category]}
                      </span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 capitalize">{s.admin_action ?? '—'}</td>
                  <td className="px-4 py-3 text-blue-500 text-xs">View →</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">{total} total</p>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  Prev
                </button>
                <span className="px-3 py-1 text-sm text-gray-600">{page} / {totalPages}</span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
