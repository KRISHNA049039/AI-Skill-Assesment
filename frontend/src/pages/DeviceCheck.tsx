import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const MSGS: Record<string, Record<string, string>> = {
  kannada: {
    title: 'ಕ್ಯಾಮೆರಾ ಮತ್ತು ಮೈಕ್ ಪರಿಶೀಲನೆ',
    desc: 'ಸಂದರ್ಶನ ಪ್ರಾರಂಭಿಸಲು ಕ್ಯಾಮೆರಾ ಮತ್ತು ಮೈಕ್ ಅನುಮತಿ ನೀಡಿ',
    btn: 'ಅನುಮತಿ ನೀಡಿ',
    start: 'ಸಂದರ್ಶನ ಪ್ರಾರಂಭಿಸಿ',
    error: 'ಕ್ಯಾಮೆರಾ/ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ.',
  },
  hindi: {
    title: 'कैमरा और माइक जांच',
    desc: 'इंटरव्यू शुरू करने के लिए कैमरा और माइक की अनुमति दें',
    btn: 'अनुमति दें',
    start: 'इंटरव्यू शुरू करें',
    error: 'कैमरा/माइक की अनुमति अस्वीकार कर दी गई। कृपया ब्राउज़र सेटिंग में अनुमति दें।',
  },
  english: {
    title: 'Camera & Microphone Check',
    desc: 'Allow camera and microphone access to start your interview',
    btn: 'Allow Access',
    start: 'Start Interview',
    error: 'Camera/microphone permission denied. Please allow access in your browser settings.',
  },
};

export default function DeviceCheck() {
  const navigate = useNavigate();
  const lang = sessionStorage.getItem('language') || 'english';
  const msgs = MSGS[lang] || MSGS.english;

  const [status, setStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);

  async function requestAccess() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(s);
      setStatus('granted');
    } catch {
      setStatus('denied');
    }
  }

  function startInterview() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    navigate('/interview');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 text-center">
        <div className="text-5xl mb-4">{status === 'granted' ? '✅' : status === 'denied' ? '❌' : '📷'}</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">{msgs.title}</h2>
        <p className="text-gray-500 text-sm mb-6">{msgs.desc}</p>

        {status === 'denied' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-red-600 text-sm">{msgs.error}</p>
          </div>
        )}

        {status === 'idle' && (
          <button
            onClick={requestAccess}
            className="w-full bg-blue-700 text-white rounded-xl py-3 font-semibold hover:bg-blue-800 active:scale-95 transition-transform"
          >
            {msgs.btn}
          </button>
        )}

        {status === 'granted' && (
          <button
            onClick={startInterview}
            className="w-full bg-green-600 text-white rounded-xl py-3 font-semibold hover:bg-green-700 active:scale-95 transition-transform"
          >
            {msgs.start} →
          </button>
        )}
      </div>
    </div>
  );
}
