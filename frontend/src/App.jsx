import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { supabase } from './supabaseClient';
import Auth from './Auth';
import Analytics from './Analytics';
import History from './History';
import Profile from './Profile';
import WaveSurfer from 'wavesurfer.js'; // ЖАҢА КІТАПХАНА ҚОСЫЛДЫ
import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import './App.css';

// ЖАҢА: Әдемі Аудио Толқын (Waveform) Плеері Компоненті
const WaveformPlayer = ({ audioUrl }) => {
  const containerRef = useRef(null);
  const wavesurferRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState('0:00');
  const [duration, setDuration] = useState('0:00');

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    if (!containerRef.current) return;

    wavesurferRef.current = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#fbbf24', // Суреттегідей сары/қызғылт сары түс
      progressColor: '#f59e0b', // Жүріп өткен жерінің түсі
      cursorColor: '#f59e0b',
      barWidth: 2,
      barRadius: 3,
      barGap: 2,
      height: 60,
      url: audioUrl,
    });

    wavesurferRef.current.on('ready', () => {
      setDuration(formatTime(wavesurferRef.current.getDuration()));
    });

    wavesurferRef.current.on('audioprocess', () => {
      setCurrentTime(formatTime(wavesurferRef.current.getCurrentTime()));
    });

    wavesurferRef.current.on('play', () => setIsPlaying(true));
    wavesurferRef.current.on('pause', () => setIsPlaying(false));

    return () => {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy();
      }
    };
  }, [audioUrl]);

  const togglePlayPause = () => {
    wavesurferRef.current?.playPause();
  };

  const skipForward = () => {
    wavesurferRef.current?.skip(5);
  };

  const skipBackward = () => {
    wavesurferRef.current?.skip(-5);
  };

  return (
    <div className="custom-waveform-player">
      <div className="waveform-header">
        <span className="waveform-title">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
          Аудио файл
        </span>
      </div>
      <div ref={containerRef} className="waveform-display"></div>
      <div className="waveform-controls">
        <span className="time-display">{currentTime}</span>
        <div className="main-controls">
          <button onClick={skipBackward} className="control-btn" title="5 секунд артқа">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" /></svg>
          </button>
          <button onClick={togglePlayPause} className="control-btn play-btn">
            {isPlaying ? (
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/></svg>
            ) : (
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            )}
          </button>
          <button onClick={skipForward} className="control-btn" title="5 секунд алға">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.334-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.334-4z" /></svg>
          </button>
        </div>
        <span className="time-display">{duration}</span>
      </div>
    </div>
  );
};

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activePage, setActivePage] = useState('home');
  const [activeTab, setActiveTab] = useState('realtime');
  const [language, setLanguage] = useState('kk-KZ');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fileResultText, setFileResultText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [speakerSegments, setSpeakerSegments] = useState([]);
  
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showPii, setShowPii] = useState(false); 

  const [isRecording, setIsRecording] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const recognitionRef = useRef(null);
  
  const [translatedText, setTranslatedText] = useState('');
  const [translateLang, setTranslateLang] = useState('ru');
  const [translating, setTranslating] = useState(false);
  const [realtimeTranslatedText, setRealtimeTranslatedText] = useState('');
  const [realtimeTranslating, setRealtimeTranslating] = useState(false);

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) {
        setAvatarUrl(session.user.user_metadata?.avatar_url || null);
      }
      setAuthLoading(false);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setAvatarUrl(session.user.user_metadata?.avatar_url || null);
      } else {
        setAvatarUrl(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let currentInterim = '';
        let currentFinal = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) currentFinal += event.results[i][0].transcript + ' ';
          else currentInterim += event.results[i][0].transcript;
        }
        if (currentFinal) setFinalText((prev) => prev + currentFinal);
        setInterimText(currentInterim);
      };
      recognition.onerror = () => setIsRecording(false);
      recognitionRef.current = recognition;
    }
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setAvatarUrl(null);
    setActivePage('home');
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      setInterimText('');
      
      const currentFullText = finalText + interimText;
      if (currentFullText.trim().length > 5) {
        setIsAiLoading(true);
        axios.post('https://audio-api-dias.onrender.com/analyze-text', { text: currentFullText })
          .then(res => setAiAnalysis(res.data.aiAnalysis))
          .catch(err => console.error(err))
          .finally(() => setIsAiLoading(false));
      }
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.lang = language === 'auto' ? '' : language;
        recognitionRef.current.start();
        setIsRecording(true);
        setAiAnalysis(null); 
        setShowPii(false);
      } else {
        alert('Браузеріңіз дауыспен жазуды қолдамайды.');
      }
    }
  };

  const handleSaveRealtime = async () => {
    const text = finalText + interimText;
    if (!text.trim()) return;
    try {
      await axios.post('https://audio-api-dias.onrender.com/save-realtime', { text, language, userId: user.id });
      setSavedMsg(' Жүйеге сәтті сақталды!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch {
      setSavedMsg(' Сақтау қатесі');
      setTimeout(() => setSavedMsg(''), 3000);
    }
  };

  const handleSaveFile = async () => {
    if (!fileResultText.trim()) return;
    try {
      await axios.post('https://audio-api-dias.onrender.com/save-realtime', { text: fileResultText, language, userId: user.id });
      setSavedMsg('✅ Жүйеге сәтті сақталды!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch {
      setSavedMsg('❌ Сақтау қатесі');
      setTimeout(() => setSavedMsg(''), 3000);
    }
  };

  const handleTranslate = async (textToTranslate) => {
    if (!textToTranslate.trim()) return;
    setTranslating(true);
    setTranslatedText('');
    try {
      const response = await axios.post('https://audio-api-dias.onrender.com/translate', { text: textToTranslate, targetLang: translateLang });
      setTranslatedText(response.data.translatedText);
    } catch {
      alert('Аудару кезінде қате шықты.');
    } finally {
      setTranslating(false);
    }
  };

  const handleRealtimeTranslate = async (textToTranslate) => {
    if (!textToTranslate.trim()) return;
    setRealtimeTranslating(true);
    setRealtimeTranslatedText('');
    try {
      const response = await axios.post('https://audio-api-dias.onrender.com/translate', { text: textToTranslate, targetLang: translateLang });
      setRealtimeTranslatedText(response.data.translatedText);
    } catch {
      alert('Аудару кезінде қате шықты.');
    } finally {
      setRealtimeTranslating(false);
    }
  };

  const handleTranscribeFile = async () => {
    if (!file) { setErrorMsg('Алдымен файлды таңдаңыз!'); return; }
    setLoading(true);
    setIsAiLoading(true);
    setFileResultText('');
    setSpeakerSegments([]);
    setAiAnalysis(null);
    setTranslatedText('');
    setErrorMsg('');
    setSavedMsg('');
    setShowPii(false);

    const formData = new FormData();
    formData.append('audioFile', file);
    formData.append('language', language);
    formData.append('userId', user.id); 

    try {
      const response = await axios.post('https://audio-api-dias.onrender.com/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFileResultText(response.data.text);
      setSpeakerSegments(response.data.speakerSegments || []);
      setAiAnalysis(response.data.aiAnalysis || null);
    } catch {
      setErrorMsg('Серверден қате шықты. API немесе интернетті тексеріңіз.');
    } finally {
      setLoading(false);
      setIsAiLoading(false);
    }
  };

  const handleDownload = async (textToDownload, format) => {
    if (!textToDownload) return;
    try {
      const response = await axios.post('https://audio-api-dias.onrender.com/download',
        { text: textToDownload, format },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const fileExtension = format === 'srt' ? 'srt' : format;
      link.setAttribute('download', `transcription.${fileExtension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      alert('Жүктеу қатесі.');
    }
  };

  if (authLoading) return <div className="loading-screen"><div className="modern-spinner"></div><p>Жүйеге қосылуда...</p></div>;
  if (!user) return <Auth onLogin={setUser} />;

  const getSentimentColor = (sentiment) => {
    if (sentiment === 'Позитивті') return '#10b981';
    if (sentiment === 'Негативті') return '#ef4444';
    return '#f59e0b';
  };

  return (
    <div className="modern-app-wrapper">
      <style>{`
        @media (max-width: 768px) {
          .modern-navbar { padding: 10px 15px; position: relative; flex-wrap: wrap; }
          .nav-links { 
            display: none; 
            width: 100%; 
            order: 3; 
            flex-direction: column; 
            gap: 5px; 
            margin-top: 10px;
            background: #fff;
            padding-bottom: 10px;
          }
          .nav-links.open { display: flex; }
          .nav-btn { width: 100%; justify-content: flex-start; padding: 12px; }
          .nav-user-container { margin-left: auto; display: flex; alignItems: center; gap: 10px; }
          .user-email-text { display: none; }
          .hamburger-btn { display: block; background: none; border: none; cursor: pointer; padding: 5px; color: #4b5563; }
          
          .split-layout { flex-direction: column; gap: 20px; }
          .layout-left, .layout-right { width: 100%; padding-right: 0; }
          .controls-row { flex-direction: column; gap: 10px; }
          .language-selector, .modern-tabs { width: 100%; }
          .tab-btn { flex: 1; justify-content: center; }
        }
        @media (min-width: 769px) { .hamburger-btn { display: none; } }
      `}</style>

      <header className="premium-header">
        <nav className="modern-navbar">
          <div className="nav-logo">
            <div className="logo-icon">
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            </div>
            <span className="logo-text">NeuroSpeech</span>
          </div>

          <div className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <button className={`nav-btn ${activePage === 'home' ? 'active' : ''}`} onClick={() => setActivePage('home')}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg><span>Басты бет</span>
            </button>
            <button className={`nav-btn ${activePage === 'history' ? 'active' : ''}`} onClick={() => setActivePage('history')}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg><span>Тарих</span>
            </button>
            <button className={`nav-btn ${activePage === 'analytics' ? 'active' : ''}`} onClick={() => setActivePage('analytics')}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg><span>Аналитика</span>
            </button>
          </div>
          
          <div className="nav-user-container">
            <button className="nav-profile-btn" onClick={() => setActivePage('profile')}>
              <div className="user-avatar-small">
                {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="nav-avatar-img" /> : user.email.charAt(0).toUpperCase()}
              </div>
              <span className="user-email-text">{user.email.split('@')[0]}</span>
              <svg className="dropdown-icon" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            <button className="hamburger-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" /></svg>
            </button>
          </div>
        </nav>
      </header>

      <main className="main-content">
        {activePage === 'history' && <History user={user} />}
        {activePage === 'analytics' && <Analytics user={user} />}
        {activePage === 'profile' && <Profile user={user} onLogout={handleLogout} onAvatarUpdate={setAvatarUrl} />}

        {activePage === 'home' && (
          <div className="app-container split-layout">
            <div className="glass-card main-workspace layout-left">
              <div className="workspace-header">
                <h1 className="title">Интеллектуалды Транскрипция</h1>
                <p className="description">Аудионы сығу, мәтінге айналдыру және қоңырауларды жіктеу</p>
              </div>

              <div className="controls-row">
                <div className="language-selector">
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#6B7280"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} className="lang-select">
                    <option value="auto">Автоматты анықтау</option>
                    <option value="kk-KZ">Қазақша (KZ)</option>
                    <option value="ru-RU">Русский (RU)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                </div>

                <div className="modern-tabs">
                  <button className={`tab-btn ${activeTab === 'realtime' ? 'active' : ''}`} onClick={() => setActiveTab('realtime')}>
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg> Дауыспен жазу
                  </button>
                  <button className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`} onClick={() => setActiveTab('upload')}>
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg> Файл жүктеу
                  </button>
                </div>
              </div>

              {activeTab === 'realtime' && (
                <div className="tab-content">
                  <div className="mic-container-modern">
                    <button className={`mic-btn-modern ${isRecording ? 'recording' : ''}`} onClick={toggleRecording}>
                      <div className="mic-icon-wrapper">
                        <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                      </div>
                      <span className="mic-text">{isRecording ? 'Тоқтату және Талдау жасау' : 'Микрофонды қосу'}</span>
                    </button>
                  </div>
                  
                  <div className="live-text-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>Жазылған мәтін:</span>

                    </div>
                    <textarea value={showPii && !isRecording ? aiAnalysis?.pii_masked_text : (finalText + interimText)} onChange={(e) => setFinalText(e.target.value)} placeholder="Сөйлеген сөзіңіз осы жерде пайда болады..." rows="6" className="modern-textarea" readOnly={showPii} />
                  </div>
                  
                  {(finalText || interimText) && (
                    <div className="action-dashboard">
                      {savedMsg && <div className="modern-toast success">{savedMsg}</div>}
                      <div className="primary-actions">
                        <button onClick={handleSaveRealtime} className="action-btn-modern primary full-width"><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg> Дерекқорға сақтау</button>
                      </div>
                      <div className="export-actions">
                        <button onClick={() => handleDownload(finalText + interimText, 'txt')} className="export-btn txt"><span>TXT</span> жүктеу</button>
                        <button onClick={() => handleDownload(finalText + interimText, 'docx')} className="export-btn docx"><span>Word</span> жүктеу</button>
                        <button onClick={() => handleDownload(finalText + interimText, 'srt')} className="export-btn srt" style={{ background: '#f59e0b', color: 'white', borderColor: '#f59e0b' }}><span>SRT</span> Субтитр</button>
                      </div>
                      
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'upload' && (
                <div className="tab-content">
                  <div className="modern-upload-zone">
                    <input type="file" accept="audio/*,video/*" id="file-upload" onChange={(e) => {
                      const selected = e.target.files[0];
                      setFile(selected); setErrorMsg(''); setFileResultText(''); setSavedMsg(''); setTranslatedText(''); setSpeakerSegments([]); setAiAnalysis(null); setShowPii(false); setAudioUrl(selected ? URL.createObjectURL(selected) : null);
                    }} className="hidden-input" />
                    <label htmlFor="file-upload" className="upload-label">
                      <div className="upload-icon"><svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg></div>
                      <span className="upload-title">{file ? file.name : 'Аудио/Видео файлды таңдаңыз'}</span>
                      <span className="upload-subtitle">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'MP3, WAV, MP4, M4A қолдау көрсетіледі'}</span>
                    </label>
                  </div>

                  {/* ЖАҢА: ЕСКІ AUDIO ТЕГІНІҢ ОРНЫНА ЖАҢА ПЛЕЕР ҚОСЫЛДЫ */}
                  {audioUrl && <WaveformPlayer audioUrl={audioUrl} />}

                  {errorMsg && <div className="modern-toast error">{errorMsg}</div>}

                  <button onClick={handleTranscribeFile} disabled={loading || !file} className="action-btn-modern primary giant mt-4">
                    {loading ? <><div className="modern-spinner small"></div> Өңделуде...</> : <><svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg> Мәтінге айналдыру және Талдау</>}
                  </button>

                  {loading && <div className="modern-progress"><div className="progress-track"><div className="progress-fill"></div></div><p>Аудио сығылуда, AI файлды талдап жатыр...</p></div>}

                  {fileResultText && (
                    <div className="action-dashboard mt-6">
                      {speakerSegments.length > 0 && (
                        <div className="bento-speaker-box">
                          <h3 className="bento-title">Диалог қатысушылары</h3>
                          <div className="modern-speaker-list">
                            {speakerSegments.map((segment, index) => {
                              const speakerNum = parseInt(segment.speaker?.replace('speaker_', '') || '0');
                              const colors = ['#4318FF', '#05CD99', '#EE5D50', '#FFB547', '#02B3E4'];
                              const color = colors[speakerNum % colors.length];
                              const minutes = Math.floor((segment.start || 0) / 60);
                              const seconds = Math.floor((segment.start || 0) % 60);
                              const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                              return (
                                <div key={index} className="speaker-card">
                                  <div className="speaker-avatar" style={{ backgroundColor: `${color}15`, color: color }}>{speakerNum + 1}</div>
                                  <div className="speaker-content">
                                    <div className="speaker-meta"><span className="speaker-name" style={{ color: color }}>Спикер {speakerNum + 1}</span><span className="speaker-time">{timeStr}</span></div>
                                    <p className="speaker-text">{segment.text}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', marginTop: '20px' }}>
                        <h3 className="bento-title" style={{ margin: 0 }}>Толық транскрипция</h3>
                        
                      </div>

                      <textarea value={showPii ? aiAnalysis?.pii_masked_text : fileResultText} onChange={(e) => setFileResultText(e.target.value)} rows="8" className="modern-textarea" readOnly={showPii} />
                      {savedMsg && <div className="modern-toast success">{savedMsg}</div>}
                      
                      <div className="primary-actions">
                        <button onClick={handleSaveFile} className="action-btn-modern primary full-width"><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg> Дерекқорға сақтау</button>
                      </div>

                      <div className="export-actions">
                        <button onClick={() => handleDownload(fileResultText, 'txt')} className="export-btn txt"><span>TXT</span></button>
                        <button onClick={() => handleDownload(fileResultText, 'docx')} className="export-btn docx"><span>Word</span></button>
                        <button onClick={() => handleDownload(fileResultText, 'srt')} className="export-btn srt" style={{ background: '#f59e0b', color: 'white', borderColor: '#f59e0b' }}><span>SRT</span> Субтитр</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="layout-right">
              <div className="glass-card ai-sidebar-card">
                <div className="ai-sidebar-header">
                  <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#4318FF"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  <h3>AI Агент Талдауы</h3>
                </div>
                <div className="ai-sidebar-content">
                  {isAiLoading ? (
                    <div className="ai-loading-state"><div className="modern-spinner"></div><p>Қоңырау жіктелуде және талдануда...</p></div>
                  ) : aiAnalysis ? (
                    <div className="ai-results">
                      <div className="ai-badges-container">
                        {aiAnalysis.category && aiAnalysis.category !== "Белгісіз" && <span className="ai-badge category-badge">📂 {aiAnalysis.category}</span>}
                        {aiAnalysis.sentiment && aiAnalysis.sentiment !== "Бейтарап" && <span className="ai-badge" style={{ backgroundColor: `${getSentimentColor(aiAnalysis.sentiment)}15`, color: getSentimentColor(aiAnalysis.sentiment), border: `1px solid ${getSentimentColor(aiAnalysis.sentiment)}50` }}>{aiAnalysis.sentiment === 'Позитивті' ? '😊 ' : '😡 '}{aiAnalysis.sentiment}</span>}
                      </div>
                      <div className="ai-result-box summary-box"><h4>📝 Мазмұны</h4><p>{aiAnalysis.summary}</p></div>
                      {aiAnalysis.action_items && aiAnalysis.action_items.length > 0 && (
                        <div className="ai-result-box action-box">
                          <h4>✅ Автоматты тапсырмалар</h4>
                          <div className="action-items-list">{aiAnalysis.action_items.map((task, i) => (<label key={i} className="action-item"><input type="checkbox" /><span>{task}</span></label>))}</div>
                        </div>
                      )}
                      {aiAnalysis.highlights && aiAnalysis.highlights.length > 0 && (
                        <div className="ai-result-box highlights-box"><h4>✨ Негізгі ойлар</h4><ul>{aiAnalysis.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul></div>
                      )}
                      {aiAnalysis.speakers && <div className="ai-result-box speakers-box"><h4>🗣 Спикерлер рөлі</h4><p>{aiAnalysis.speakers}</p></div>}
                    </div>
                  ) : (
                    <div className="ai-empty-state"><svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="#CBD5E1" style={{ marginBottom: '10px' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg><p>Дауыспен жазғанда немесе файл жүктегенде AI талдау осында автоматты түрде шығады.</p></div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <VercelAnalytics />
    </div>
  );
}

export default App;
