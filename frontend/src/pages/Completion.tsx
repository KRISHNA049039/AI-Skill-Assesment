import React from 'react';
import { useNavigate } from 'react-router-dom';

const MSGS: Record<string, Record<string, string>> = {
  kannada: {
    title: 'ಸಂದರ್ಶನ ಪೂರ್ಣಗೊಂಡಿದೆ!',
    body: 'ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಫಲಿತಾಂಶ ಶೀಘ್ರದಲ್ಲೇ ತಿಳಿಸಲಾಗುವುದು.',
    again: 'ಮತ್ತೊಮ್ಮೆ ಪ್ರಾರಂಭಿಸಿ',
  },
  hindi: {
    title: 'इंटरव्यू पूरा हुआ!',
    body: 'आपके जवाब प्राप्त हो गए हैं। परिणाम जल्द ही सूचित किया जाएगा।',
    again: 'फिर से शुरू करें',
  },
  english: {
    title: 'Interview Complete!',
    body: 'Your responses have been received. You will be notified of the results shortly.',
    again: 'Start Again',
  },
};

export default function Completion() {
  const navigate = useNavigate();
  const lang = sessionStorage.getItem('language') || 'english';
  const msgs = MSGS[lang] || MSGS.english;

  return (
    <div className="min-h-screen bg-green-900 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-3">{msgs.title}</h2>
        <p className="text-gray-500 mb-6">{msgs.body}</p>
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <p className="text-green-700 text-sm font-medium">AI SkillFit — Karnataka EDCS</p>
        </div>
        <button
          onClick={() => { sessionStorage.clear(); navigate('/'); }}
          className="w-full bg-blue-700 text-white rounded-xl py-3 font-semibold hover:bg-blue-800"
        >
          {msgs.again}
        </button>
      </div>
    </div>
  );
}
