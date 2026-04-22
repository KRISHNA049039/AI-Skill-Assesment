import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  function login(e: React.FormEvent) {
    e.preventDefault();
    // Demo credentials
    if ((user === 'admin' && pass === 'admin123') || (user === 'district' && pass === 'district123')) {
      sessionStorage.setItem('adminRole', user === 'admin' ? 'state' : 'district');
      navigate('/admin/dashboard');
    } else {
      setError('Invalid credentials. Use admin/admin123 or district/district123');
    }
  }

  return (
    <div className="min-h-screen bg-blue-900 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🏛️</div>
          <h1 className="text-xl font-bold text-gray-800">AI SkillFit Admin</h1>
          <p className="text-gray-500 text-sm">Karnataka EDCS Dashboard</p>
        </div>

        <form onSubmit={login} className="space-y-4">
          <input
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Username"
            value={user}
            onChange={e => setUser(e.target.value)}
          />
          <input
            type="password"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Password"
            value={pass}
            onChange={e => setPass(e.target.value)}
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            className="w-full bg-blue-700 text-white rounded-xl py-3 font-semibold hover:bg-blue-800"
          >
            Login
          </button>
        </form>

        <p className="text-gray-400 text-xs text-center mt-4">
          Demo: admin/admin123 (State) · district/district123 (District)
        </p>
      </div>
    </div>
  );
}
