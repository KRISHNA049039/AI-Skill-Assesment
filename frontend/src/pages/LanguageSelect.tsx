import React from 'react';
import { useNavigate } from 'react-router-dom';

const LANGUAGES = [
  { code: 'kannada', label: 'ಕನ್ನಡ', sub: 'Kannada' },
  { code: 'hindi',   label: 'हिंदी',  sub: 'Hindi' },
  { code: 'english', label: 'English', sub: 'English' },
];

export default function LanguageSelect() {
  const navigate = useNavigate();

  function select(lang: string) {
    sessionStorage.setItem('language', lang);
    navigate('/profile');
  }

  return (
    <div className="min-h-screen bg-blue-900 flex flex-col items-center justify-center px-4">
      <div className="mb-8 text-center">
        <div className="text-5xl mb-3">🎯</div>
        <h1 className="text-white text-2xl font-bold">AI SkillFit</h1>
        <p className="text-blue-200 text-sm mt-1">Karnataka Workforce Assessment</p>
      </div>

      <div className="w-full max-w-sm space-y-3">
        <p className="text-blue-100 text-center text-sm mb-4">ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ / भाषा चुनें / Select Language</p>
        {LANGUAGES.map(l => (
          <button
            key={l.code}
            onClick={() => select(l.code)}
            className="w-full bg-white rounded-xl py-4 px-6 flex items-center justify-between shadow hover:bg-blue-50 active:scale-95 transition-transform"
          >
            <span className="text-xl font-semibold text-gray-800">{l.label}</span>
            <span className="text-gray-400 text-sm">{l.sub}</span>
          </button>
        ))}
      </div>

      <p className="text-blue-300 text-xs mt-8 text-center">
        Directorate of Electronic Delivery of Citizen Services (EDCS)
      </p>
    </div>
  );
}
