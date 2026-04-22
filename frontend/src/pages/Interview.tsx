import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createSession, uploadResponse, completeSession } from '../api';

const LANG_CODES: Record<string, string> = { kannada: 'kn-IN', hindi: 'hi-IN', english: 'en-IN' };

const UI: Record<string, Record<string, string>> = {
  kannada: { recording: 'ರೆಕಾರ್ಡಿಂಗ್...', stop: 'ನಿಲ್ಲಿಸಿ', retry: 'ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ', processing: 'ಪ್ರಕ್ರಿಯೆ...', done: 'ಮುಗಿದಿದೆ' },
  hindi:   { recording: 'रिकॉर्डिंग...', stop: 'रोकें', retry: 'कृपया दोबारा बोलें', processing: 'प्रक्रिया...', done: 'पूर्ण' },
  english: { recording: 'Recording...', stop: 'Stop', retry: 'Please repeat your answer', processing: 'Processing...', done: 'Done' },
};

export default function Interview() {
  const navigate = useNavigate();
  const lang = sessionStorage.getItem('language') || 'english';
  const profile = JSON.parse(sessionStorage.getItem('profile') || '{}');
  const ui = UI[lang] || UI.english;

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<any>(null);
  const [phase, setPhase] = useState<'loading' | 'question' | 'recording' | 'processing' | 'retry' | 'done'>('loading');
  const [transcript, setTranscript] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await createSession(profile);
        setSessionId(res.session_id);
        setQuestion(res.question);
        setPhase('question');
        speakQuestion(res.question.question_text);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  function speakQuestion(text: string) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const targetLang = LANG_CODES[lang] || 'en-IN';
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.9;

    // Pick the best available voice for the language
    const voices = window.speechSynthesis.getVoices();
    const match =
      voices.find(v => v.lang === targetLang) ||
      voices.find(v => v.lang.startsWith(targetLang.split('-')[0])) ||
      voices.find(v => v.lang.startsWith('en'));

    if (match) utt.voice = match;
    utt.lang = match?.lang || targetLang;

    // Voices may not be loaded yet — retry once after they load
    if (voices.length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        speakQuestion(text);
      };
      return;
    }

    window.speechSynthesis.speak(utt);
  }

  async function startRecording() {
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); };
      mr.start(200);
      mediaRef.current = mr;
      setPhase('recording');

      // Auto-stop after 60s
      silenceTimer.current = setTimeout(() => stopRecording(), 60000);
    } catch (e) {
      console.error('Mic error', e);
    }
  }

  function stopRecording() {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stop();
      mediaRef.current.onstop = async () => {
        await processResponse();
      };
    }
  }

  async function processResponse() {
    if (!sessionId || !question) return;
    setPhase('processing');
    const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
    try {
      const result = await uploadResponse(sessionId, question.question_id, blob);
      setTranscript(result.transcript);

      if (result.retry_prompt && retryCount < 1) {
        setRetryCount(r => r + 1);
        setPhase('retry');
        return;
      }

      setRetryCount(0);
      await loadNextQuestion();
    } catch (e) {
      console.error(e);
      await loadNextQuestion();
    }
  }

  async function loadNextQuestion() {
    if (!sessionId) return;
    const { getNextQuestion } = await import('../api');
    const next = await getNextQuestion(sessionId);
    if (!next) {
      await completeSession(sessionId);
      setPhase('done');
      setTimeout(() => navigate('/done'), 1500);
    } else {
      setQuestion(next);
      setPhase('question');
      speakQuestion(next.question_text);
    }
  }

  const progress = question ? Math.round((question.question_number / question.total_questions) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Progress bar */}
        {question && (
          <div className="mb-4">
            <div className="flex justify-between text-gray-400 text-xs mb-1">
              <span>{lang === 'kannada' ? 'ಪ್ರಶ್ನೆ' : lang === 'hindi' ? 'प्रश्न' : 'Question'} {question.question_number}/{question.total_questions}</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {/* Question card */}
        <div className="bg-gray-800 rounded-2xl p-6 mb-6 min-h-32 flex flex-col justify-center">
          {phase === 'loading' && <p className="text-gray-400 text-center">Loading...</p>}
          {(phase === 'question' || phase === 'recording' || phase === 'processing') && question && (
            <>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">🤖</span>
                <span className="text-blue-400 text-sm font-medium">AI SkillFit</span>
              </div>
              <p className="text-white text-lg leading-relaxed">{question.question_text}</p>
              <button
                onClick={() => speakQuestion(question.question_text)}
                className="mt-3 text-blue-400 text-sm flex items-center gap-1 hover:text-blue-300"
              >
                🔊 {lang === 'kannada' ? 'ಮತ್ತೆ ಕೇಳಿ' : lang === 'hindi' ? 'फिर सुनें' : 'Replay'}
              </button>
            </>
          )}
          {phase === 'retry' && (
            <div className="text-center">
              <p className="text-yellow-400 text-lg mb-2">⚠️</p>
              <p className="text-yellow-300">{ui.retry}</p>
              {transcript && <p className="text-gray-400 text-sm mt-2 italic">"{transcript}"</p>}
            </div>
          )}
          {phase === 'done' && (
            <p className="text-green-400 text-center text-xl">✅ {ui.done}</p>
          )}
        </div>

        {/* Controls */}
        {phase === 'question' && (
          <button
            onClick={startRecording}
            className="w-full bg-red-600 text-white rounded-2xl py-5 text-xl font-bold hover:bg-red-700 active:scale-95 transition-transform flex items-center justify-center gap-3"
          >
            <span className="w-4 h-4 bg-white rounded-full animate-pulse" />
            {lang === 'kannada' ? 'ಉತ್ತರ ನೀಡಿ' : lang === 'hindi' ? 'जवाब दें' : 'Record Answer'}
          </button>
        )}

        {phase === 'recording' && (
          <button
            onClick={stopRecording}
            className="w-full bg-gray-600 text-white rounded-2xl py-5 text-xl font-bold hover:bg-gray-700 active:scale-95 transition-transform"
          >
            ⏹ {ui.stop}
          </button>
        )}

        {phase === 'processing' && (
          <div className="w-full bg-gray-700 rounded-2xl py-5 text-center text-gray-300 text-lg">
            ⏳ {ui.processing}
          </div>
        )}

        {phase === 'retry' && (
          <button
            onClick={startRecording}
            className="w-full bg-yellow-600 text-white rounded-2xl py-5 text-xl font-bold hover:bg-yellow-700 active:scale-95 transition-transform"
          >
            🎙 {lang === 'kannada' ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : lang === 'hindi' ? 'फिर कोशिश करें' : 'Try Again'}
          </button>
        )}
      </div>
    </div>
  );
}
