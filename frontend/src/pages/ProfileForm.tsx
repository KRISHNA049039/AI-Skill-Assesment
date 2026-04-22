import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const DISTRICTS = [
  'Bagalkot','Ballari','Belagavi','Bengaluru Rural','Bengaluru Urban',
  'Bidar','Chamarajanagar','Chikkaballapur','Chikkamagaluru','Chitradurga',
  'Dakshina Kannada','Davanagere','Dharwad','Gadag','Hassan',
  'Haveri','Kalaburagi','Kodagu','Kolar','Koppal',
  'Mandya','Mysuru','Raichur','Ramanagara','Shivamogga',
  'Tumakuru','Udupi','Uttara Kannada','Vijayapura','Yadgir',
];

const DOMAINS: Record<string, Record<string, string>> = {
  kannada: {
    blue_collar: 'ಬ್ಲೂ ಕಾಲರ್ ಕೆಲಸ',
    polytechnic: 'ಪಾಲಿಟೆಕ್ನಿಕ್ / ತಾಂತ್ರಿಕ',
    semi_skilled: 'ಅರೆ-ನುರಿತ ಕೆಲಸ',
  },
  hindi: {
    blue_collar: 'ब्लू कॉलर कार्य',
    polytechnic: 'पॉलिटेक्निक / तकनीकी',
    semi_skilled: 'अर्ध-कुशल कार्य',
  },
  english: {
    blue_collar: 'Blue Collar Trade',
    polytechnic: 'Polytechnic / Technical',
    semi_skilled: 'Semi-Skilled Work',
  },
};

const LABELS: Record<string, Record<string, string>> = {
  kannada: { name: 'ಹೆಸರು', district: 'ಜಿಲ್ಲೆ', domain: 'ಕೌಶಲ್ಯ ವಿಭಾಗ', next: 'ಮುಂದೆ' },
  hindi:   { name: 'नाम', district: 'जिला', domain: 'कौशल क्षेत्र', next: 'आगे' },
  english: { name: 'Full Name', district: 'District', domain: 'Skill Domain', next: 'Next' },
};

export default function ProfileForm() {
  const navigate = useNavigate();
  const lang = sessionStorage.getItem('language') || 'english';
  const labels = LABELS[lang] || LABELS.english;
  const domains = DOMAINS[lang] || DOMAINS.english;

  const [name, setName] = useState('');
  const [district, setDistrict] = useState('');
  const [domain, setDomain] = useState('');
  const [error, setError] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !district || !domain) {
      setError('Please fill all fields');
      return;
    }
    sessionStorage.setItem('profile', JSON.stringify({ candidate_name: name.trim(), district, skill_domain: domain, language: lang }));
    navigate('/device-check');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">👤</div>
          <h2 className="text-xl font-bold text-gray-800">
            {lang === 'kannada' ? 'ನಿಮ್ಮ ವಿವರ' : lang === 'hindi' ? 'आपकी जानकारी' : 'Your Details'}
          </h2>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{labels.name}</label>
            <input
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={labels.name}
              lang={lang === 'kannada' ? 'kn' : lang === 'hindi' ? 'hi' : 'en'}
              inputMode="text"
              autoComplete="name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{labels.district}</label>
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={district}
              onChange={e => setDistrict(e.target.value)}
            >
              <option value="">-- {labels.district} --</option>
              {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{labels.domain}</label>
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={domain}
              onChange={e => setDomain(e.target.value)}
            >
              <option value="">-- {labels.domain} --</option>
              {Object.entries(domains).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            className="w-full bg-blue-700 text-white rounded-xl py-3 font-semibold text-lg hover:bg-blue-800 active:scale-95 transition-transform"
          >
            {labels.next} →
          </button>
        </form>
      </div>
    </div>
  );
}
