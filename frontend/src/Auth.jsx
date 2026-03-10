import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import './Auth.css';

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    if (e) e.preventDefault(); // Форманың қайта жүктелуін тоқтату
    setLoading(true);
    setError('');
    setMessage('');

    if (!email || !password) {
      setError('Email және пароль енгізіңіз!');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        // Кіру
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        onLogin(data.user);
      } else {
        // Тіркелу
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage('Тіркелу сәтті! Email-ге растау хаты жіберілді. Тексеріңіз.');
      }
    } catch (err) {
      if (err.message === 'Invalid login credentials') {
        setError('Email немесе пароль қате!');
      } else if (err.message === 'User already registered') {
        setError('Бұл email тіркелген. Кіруге тырысыңыз.');
      } else {
        setError('Қате шықты. Қайта көріңіз.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      {/* Артқы фондағы декоративті элементтер */}
      <div className="auth-blob blob-1"></div>
      <div className="auth-blob blob-2"></div>

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-icon">
            <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h1 className="auth-title">NeuroSpeech</h1>
          <p className="auth-subtitle">
            {isLogin ? 'Жүйеге қош келдіңіз' : 'Жаңа аккаунт жасаңыз'}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            className={`auth-tab ${isLogin ? 'active' : ''}`}
            onClick={() => { setIsLogin(true); setError(''); setMessage(''); }}
          >
            Кіру
          </button>
          <button
            className={`auth-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => { setIsLogin(false); setError(''); setMessage(''); }}
          >
            Тіркелу
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email мекенжайы</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </span>
              <input
                type="email"
                placeholder="hello@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Пароль</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </span>
              <input
                type="password"
                placeholder="Кемінде 6 символ"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div className="auth-alert error">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {error}
            </div>
          )}
          {message && (
            <div className="auth-alert success">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {message}
            </div>
          )}

          <button
            type="submit"
            className="auth-btn"
            disabled={loading}
          >
            {loading ? (
              <span className="btn-loading-state">
                <div className="auth-spinner"></div> Жүктелуде...
              </span>
            ) : (
              isLogin ? 'Жүйеге кіру' : 'Тіркелу'
            )}
          </button>
        </form>

        <div className="auth-switch">
          <p>
            {isLogin ? 'Аккаунт жоқ па? ' : 'Аккаунт бар ма? '}
            <button type="button" className="switch-btn" onClick={() => { setIsLogin(!isLogin); setError(''); setMessage(''); }}>
              {isLogin ? 'Тіркелу' : 'Кіру'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Auth;