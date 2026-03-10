import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './History.css';

function History({ user }) {  // <-- ОСЫ ЖЕРГЕ { user } ҚОСЫЛУЫ ШАРТ
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Сүзгі стейттері 
  const [filterLanguage, setFilterLanguage] = useState('all');
  const [filterSource, setFilterSource] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all'); 
  const [filterSentiment, setFilterSentiment] = useState('all'); 
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Тарихты серверден алу
const fetchHistory = async () => {
    if (!user || !user.id) return; // ЖАҢА: User жоқ болса тоқтатады

    setLoading(true);
    try {
      // ЖАҢА: params ішіне міндетті түрде userId салып жібереміз
      const params = { userId: user.id }; 
      if (filterLanguage !== 'all') params.language = filterLanguage;
      if (filterSource !== 'all') params.source = filterSource;
      if (filterCategory !== 'all') params.category = filterCategory; 
      if (filterSentiment !== 'all') params.sentiment = filterSentiment; 
      if (filterDateFrom) params.dateFrom = filterDateFrom;
      if (filterDateTo) params.dateTo = filterDateTo;

      const response = await axios.get('https://audio-api-dias.onrender.com/history', { params });
      setRecords(response.data);
    } catch (err) {
      console.error('Тарихты алу қатесі:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filterLanguage, filterSource, filterCategory, filterSentiment, filterDateFrom, filterDateTo]);

  // Жазбаны өшіру
  const handleDelete = async (id) => {
    if (!window.confirm('Бұл жазбаны шынымен өшіресіз бе?')) return;
    try {
      await axios.delete(`https://audio-api-dias.onrender.com/history/${id}`);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      if (selectedRecord?.id === id) setSelectedRecord(null);
    } catch (err) {
      alert('Өшіру кезінде қате шықты.');
    }
  };

  // Файлды жүктеу
  const handleDownload = async (text, format) => {
    try {
      const response = await axios.post(
        'https://audio-api-dias.onrender.com/download',
        { text, format },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      // ЖАҢА: Форматқа қарай кеңейтімді дұрыс қою
      const fileExtension = format === 'srt' ? 'srt' : format;
      link.setAttribute('download', `transcription.${fileExtension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Жүктеу қатесі.');
    }
  };

  // Күнді форматтау
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('kk-KZ', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getLanguageLabel = (lang) => {
    const map = { 'kk-KZ': 'Қазақша', 'ru-RU': 'Орысша', 'en-US': 'English', 'auto': 'Авто' };
    return map[lang] || lang;
  };

  // Эмоция түстері
  const getSentimentColor = (sentiment) => {
    if (sentiment === 'Позитивті') return '#10b981';
    if (sentiment === 'Негативті') return '#ef4444';
    return '#f59e0b';
  };

  return (
    <div className="modern-history-container">
      <style>{`
        @media (max-width: 768px) {
          .history-bento-layout { display: block; }
          .history-list-card { width: 100%; display: block; }
          .history-detail-card { width: 100%; display: none; border-left: none; padding-left: 0; margin-top: 20px; }
          
          /* Мобильді режимде жазба таңдалса */
          .history-bento-layout.mobile-show-detail .history-list-card { display: none; }
          .history-bento-layout.mobile-show-detail .history-detail-card { display: block; }
          
          .filter-grid { grid-template-columns: 1fr; }
          .filter-actions { flex-direction: column; }
        }
      `}</style>
      <div className="history-header-main">
        <div>
          <h2 className="dashboard-title">Сақталған жазбалар</h2>
          <p className="dashboard-subtitle">Бұрын жасалған транскрипциялар тарихы және AI жіктеуі</p>
        </div>
      </div>

      {/* СҮЗГІ ПАНЕЛІ */}
      <div className="modern-filter-panel">
        <div className="filter-grid">
          <div className="filter-item">
            <label>Тіл</label>
            <div className="modern-select-wrapper">
              <select value={filterLanguage} onChange={(e) => setFilterLanguage(e.target.value)}>
                <option value="all">Барлығы</option>
                <option value="kk-KZ">Қазақша</option>
                <option value="ru-RU">Орысша</option>
                <option value="en-US">Ағылшынша</option>
                <option value="auto">Авто</option>
              </select>
              <svg className="select-icon" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          <div className="filter-item">
            <label>Көз (Дереккөз)</label>
            <div className="modern-select-wrapper">
              <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
                <option value="all">Барлығы</option>
                <option value="upload">Файл жүктеу</option>
                <option value="realtime">Дауыспен жазу</option>
              </select>
              <svg className="select-icon" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          <div className="filter-item">
            <label>Санат (Категория)</label>
            <div className="modern-select-wrapper">
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                <option value="all">Барлық санаттар</option>
                <option value="Сату">Сату</option>
                <option value="Қолдау">Қолдау</option>
                <option value="Кеңес беру">Кеңес беру</option>
                <option value="Шағым">Шағым</option>
                <option value="Спам">Спам</option>
                <option value="Жиналыс">Жиналыс</option>
              </select>
              <svg className="select-icon" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          <div className="filter-item">
            <label>Тоналдық (Эмоция)</label>
            <div className="modern-select-wrapper">
              <select value={filterSentiment} onChange={(e) => setFilterSentiment(e.target.value)}>
                <option value="all">Барлығы</option>
                <option value="Позитивті">Позитивті</option>
                <option value="Негативті">Негативті</option>
                <option value="Бейтарап">Бейтарап</option>
              </select>
              <svg className="select-icon" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          <div className="filter-item">
            <label>Бастапқы күн</label>
            <input type="date" className="modern-input" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          </div>

          <div className="filter-item">
            <label>Соңғы күн</label>
            <input type="date" className="modern-input" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          </div>
        </div>

        <div className="filter-actions">
          <button className="action-btn-modern outline" onClick={() => {
            setFilterLanguage('all'); setFilterSource('all'); setFilterCategory('all'); setFilterSentiment('all'); setFilterDateFrom(''); setFilterDateTo('');
            setTimeout(fetchHistory, 100);
          }}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Тазалау
          </button>
          <button className="action-btn-modern primary" onClick={fetchHistory}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            Іздеу
          </button>
        </div>
      </div>

      {/* НЕГІЗГІ МАЗМҰН */}
      <div className={`history-bento-layout ${selectedRecord ? 'mobile-show-detail' : ''}`}>
        
        {/* СОЛ ЖАҚ: Тізім */}
        <div className="history-list-card">
          <div className="list-header">
            <h3>Нәтижелер <span className="badge-count">{records.length}</span></h3>
          </div>

          <div className="records-scroll-area">
            {loading ? (
              <div className="state-container">
                <div className="modern-spinner"></div>
                <p>Тарих жүктелуде...</p>
              </div>
            ) : records.length === 0 ? (
              <div className="state-container">
                <svg width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="#CBD5E1"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                <p>Бұл сүзгі бойынша жазба жоқ</p>
              </div>
            ) : (
              records.map((record) => (
                <div key={record.id} className={`history-item ${selectedRecord?.id === record.id ? 'active' : ''}`} onClick={() => setSelectedRecord(record)}>
                  <div className="item-meta" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    <span className={`tag ${record.source === 'realtime' ? 'green' : 'purple'}`}>
                      {record.source === 'realtime' ? (
                        <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                      ) : (
                        <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      )}
                      {record.source === 'realtime' ? 'Дауыс' : 'Файл'}
                    </span>
                    <span className="tag blue">{getLanguageLabel(record.language)}</span>
                    
                    {record.category && record.category !== 'Белгісіз' && (
                      <span className="tag" style={{ background: '#eff6ff', color: '#3b82f6', border: '1px solid #bfdbfe' }}>
                        📂 {record.category}
                      </span>
                    )}
                    {record.sentiment && record.sentiment !== 'Бейтарап' && (
                      <span className="tag" style={{ backgroundColor: `${getSentimentColor(record.sentiment)}15`, color: getSentimentColor(record.sentiment), border: `1px solid ${getSentimentColor(record.sentiment)}50` }}>
                        {record.sentiment === 'Позитивті' ? '😊 ' : '😡 '} {record.sentiment}
                      </span>
                    )}
                  </div>
                  
                  <p className="item-preview">
                    {record.text.substring(0, 70)} {record.text.length > 70 ? '...' : ''}
                  </p>
                  <div className="item-footer">
                    <span className="item-date">{formatDate(record.created_at)}</span>
                    <span className="item-words">{record.word_count} сөз</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ОҢ ЖАҚ: Толық мәтін */}
        <div className="history-detail-card">
          {selectedRecord ? (
            <>
              <div className="mobile-back-btn" style={{ marginBottom: '15px', display: 'none' }}>
                <button onClick={() => setSelectedRecord(null)} className="action-btn-modern outline small" style={{width: '100%'}}>
                  ← Тізімге оралу
                </button>
                <style>{`@media (max-width: 768px) { .mobile-back-btn { display: block !important; } }`}</style>
              </div>
              <div className="detail-header-row">
                <div>
                  <h3 className="detail-title">Мәтін көрінісі</h3>
                  <div className="detail-badges">
                    <span className="tag light">{formatDate(selectedRecord.created_at)}</span>
                    <span className="tag light">{selectedRecord.word_count} сөз</span>
                  </div>
                </div>
                <button className="action-btn-modern danger-icon" onClick={() => handleDelete(selectedRecord.id)}>
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>

              <textarea
                className="modern-textarea detail-text"
                value={selectedRecord.text}
                onChange={(e) => setSelectedRecord({ ...selectedRecord, text: e.target.value })}
              />

              <div className="detail-export-zone">
                <span className="export-label">Форматты таңдап жүктеңіз:</span>
                <div className="export-actions">
                  <button onClick={() => handleDownload(selectedRecord.text, 'txt')} className="export-btn txt"><span>TXT</span> жүктеу</button>
                  <button onClick={() => handleDownload(selectedRecord.text, 'docx')} className="export-btn docx"><span>Word</span> жүктеу</button>
                  {/* ЖАҢА: PDF орнына SRT түймесі */}
                  <button onClick={() => handleDownload(selectedRecord.text, 'srt')} className="export-btn srt" style={{ background: '#f59e0b', color: 'white', borderColor: '#f59e0b' }}><span>SRT</span> Субтитр</button>
                </div>
              </div>
            </>
          ) : (
            <div className="state-container">
              <svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="#E2E8F0"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <p className="placeholder-text">Толық мәтінді көру үшін сол жақтан<br/>жазбалардың бірін таңдаңыз.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default History;