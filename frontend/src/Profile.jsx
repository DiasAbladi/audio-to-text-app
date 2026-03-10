import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import './Profile.css';

// ЖАҢА: onAvatarUpdate пропсын қабылдаймыз
function Profile({ user, onLogout, onAvatarUpdate }) {
  const [avatarUrl, setAvatarUrl] = useState(user?.user_metadata?.avatar_url || null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  const [showPwdModal, setShowPwdModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const handleAvatarUpload = async (event) => {
    try {
      setUploading(true);
      const file = event.target.files[0];
      if (!file) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      const publicUrl = data.publicUrl;

      await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      });

      setAvatarUrl(publicUrl);
      // ЖАҢА: Басты беттегі аватарды жаңарту үшін функцияны шақырамыз
      onAvatarUpdate(publicUrl);
      
    } catch (error) {
      alert('Сурет жүктеу кезінде қате шықты: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: oldPassword,
      });

      if (verifyError) {
        throw new Error('Ескі құпия сөз қате енгізілді!');
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) throw updateError;

      alert('✅ Құпия сөз сәтті жаңартылды!');
      setShowPwdModal(false);
      setOldPassword('');
      setNewPassword('');
    } catch (error) {
      setPwdError(error.message);
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="modern-profile-container">
      <style>{`
        @media (max-width: 768px) {
          .profile-bento-layout { grid-template-columns: 1fr; }
        }
      `}</style>
      <div className="profile-header-main">
        <h2 className="dashboard-title">Жеке кабинет</h2>
        <p className="dashboard-subtitle">Аккаунт баптаулары мен қауіпсіздік</p>
      </div>

      <div className="profile-bento-layout">
        
        <div className="profile-card user-info-card">
          <div className="profile-cover"></div>
          
          <div className="avatar-huge-wrapper" onClick={() => fileInputRef.current.click()}>
            {uploading ? (
              <div className="avatar-huge loading"><div className="spinner-small"></div></div>
            ) : avatarUrl ? (
              <img src={avatarUrl} alt="Аватар" className="avatar-huge img" />
            ) : (
              <div className="avatar-huge text">{user?.email?.charAt(0).toUpperCase()}</div>
            )}
            <div className="avatar-overlay">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>
          <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleAvatarUpload} />
          
          <div className="user-details">
            <h3 className="user-email-large">{user?.email}</h3>
            <span className="user-role-badge">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Premium (Дипломдық нұсқа)
            </span>
          </div>

          <div className="user-stats-mini">
            <div className="stat-box">
              <span className="stat-val">100%</span>
              <span className="stat-lbl">Дәлдік</span>
            </div>
            <div className="stat-box">
              <span className="stat-val">Шексіз</span>
              <span className="stat-lbl">Тариф</span>
            </div>
          </div>
        </div>

        <div className="profile-card settings-card">
          <h3 className="settings-title">Жүйелік баптаулар</h3>
          
          <div className="settings-list">
            <div className="setting-item">
              <div className="setting-info">
                <div className="setting-icon blue">
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                </div>
                <div>
                  <h4>Қараңғы режим</h4>
                  <p>Жүйенің визуалды темасын өзгерту</p>
                </div>
              </div>
              <label className="modern-toggle">
                <input type="checkbox" checked={isDarkMode} onChange={(e) => setIsDarkMode(e.target.checked)} />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <div className="setting-icon green">
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <div>
                  <h4>Хабарландырулар</h4>
                  <p>Аналитика мен есептер туралы хат алу</p>
                </div>
              </div>
              <label className="modern-toggle">
                <input type="checkbox" defaultChecked />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <hr className="divider" />

          <h3 className="settings-title">Қауіпсіздік</h3>
          <div className="security-actions">
            <button className="action-btn-modern outline" onClick={() => setShowPwdModal(true)}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              Құпия сөзді жаңарту
            </button>
            <button className="action-btn-modern danger-fill" onClick={onLogout}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Жүйеден шығу
            </button>
          </div>
        </div>
      </div>

      {showPwdModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Құпия сөзді жаңарту</h3>
              <button className="close-btn" onClick={() => { setShowPwdModal(false); setPwdError(''); }}>✕</button>
            </div>
            <form onSubmit={handlePasswordChange} className="modal-body">
              <div className="form-group">
                <label>Ескі құпия сөз</label>
                <input 
                  type="password" 
                  placeholder="Қазіргі құпия сөзіңізді жазыңыз" 
                  value={oldPassword} 
                  onChange={(e) => setOldPassword(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Жаңа құпия сөз</label>
                <input 
                  type="password" 
                  placeholder="Жаңа құпия сөз (кемінде 6 символ)" 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  required 
                  minLength="6"
                />
              </div>
              {pwdError && <div className="modal-error">{pwdError}</div>}
              <button type="submit" className="action-btn-modern primary full-width mt-4" disabled={pwdLoading}>
                {pwdLoading ? 'Сақталуда...' : 'Сақтау'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Profile;