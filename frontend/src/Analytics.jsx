import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import './Analytics.css';

const COLORS = ['#4318FF', '#05CD99', '#FFB547', '#EE5D50', '#8b5cf6', '#0ea5e9'];

// Түстер тізімін кеңейттік (Егер базадан сөздер басқаша келсе, бәрібір танитындай етіп)
const SENTIMENT_COLORS = { 
  'Позитивті': '#10b981', 
  'Позитивтi': '#10b981', // Латын 'i' әрпімен келетін қате нұсқасы үшін
  'Негативті': '#ef4444', 
  'Негативтi': '#ef4444',
  'Бейтарап': '#f59e0b', 
  'Белгісіз': '#94a3b8',
  'Анықталмады': '#cbd5e1'
};

// ЖАҢА: props арқылы { user } қабылдаймыз (Тек өз аналитикасын көру үшін)
function Analytics({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [user]);

  const fetchAnalytics = async () => {
    if (!user) return; // User болмаса орындалмайды

    setLoading(true);
    try {
      // ЖАҢА: Сұраныстарға userId қосып жібереміз
      const response = await axios.get('https://audio-api-dias.onrender.com/analytics', { params: { userId: user.id } });
      const historyRes = await axios.get('https://audio-api-dias.onrender.com/history', { params: { userId: user.id } });
      
      const allRecords = historyRes.data;

      const categoryStats = {};
      const sentimentStats = {};

      allRecords.forEach(item => {
        // Категориялар: Бос болса 'Жіктелмеген' деп аламыз
        const cat = item.category && item.category.trim() !== '' && item.category !== 'Белгісіз' 
                    ? item.category 
                    : 'Жіктелмеген';
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
        
        // Эмоциялар: Бос болса 'Анықталмады' деп аламыз
        const sent = item.sentiment && item.sentiment.trim() !== '' && item.sentiment !== 'Белгісіз' 
                     ? item.sentiment 
                     : 'Анықталмады';
        sentimentStats[sent] = (sentimentStats[sent] || 0) + 1;
      });

      const categoryData = Object.keys(categoryStats).map(key => ({ name: key, value: categoryStats[key] }));
      const sentimentData = Object.keys(sentimentStats).map(key => ({ name: key, value: sentimentStats[key] }));

      setData({
        ...response.data,
        categoryData,
        sentimentData
      });
    } catch (err) {
      console.error('Analytics қатесі:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics();
  };

  if (loading && !refreshing) {
    return (
      <div className="analytics-loading">
        <div className="modern-spinner"></div>
        <p>Деректер синхрондалуда...</p>
      </div>
    );
  }

  if (!data) {
    return <div className="analytics-error">Сервермен байланыс жоқ.</div>;
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-tooltip">
          <p className="tooltip-label">{payload[0].name || label}</p>
          <p className="tooltip-value">
            <span className="tooltip-dot" style={{ backgroundColor: payload[0].fill }}></span>
            {`${payload[0].value} жазба`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="modern-dashboard">
      <style>{`
        @media (max-width: 768px) {
          .bento-stats { grid-template-columns: 1fr; }
          .bento-charts { grid-template-columns: 1fr; }
          .bento-chart-card.wide { grid-column: span 1; }
        }
      `}</style>
      {/* 1. БАСҚАРУ ПАНЕЛІ */}
      <div className="dashboard-header">
        <div>
          <h2 className="dashboard-title">Бақылау тақтасы</h2>
          <p className="dashboard-subtitle">Жобаның негізгі көрсеткіштері мен статистикасы</p>
        </div>
        <div className="header-actions">
          <button className="action-btn outline" onClick={handleRefresh} disabled={refreshing}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? 'Жаңартылуда...' : 'Жаңарту'}
          </button>
          <button className="action-btn primary" onClick={() => window.print()}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Есепті жүктеу
          </button>
        </div>
      </div>

      {/* 2. СТАТИСТИКА */}
      <div className="bento-stats">
        <div className="bento-card">
          <div className="bento-icon-wrapper purple">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="bento-info">
            <p className="bento-label">Барлық жазба</p>
            <h3 className="bento-value">{data.total}</h3>
          </div>
        </div>

        <div className="bento-card">
          <div className="bento-icon-wrapper green">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div className="bento-info">
            <p className="bento-label">Сөздер саны</p>
            <h3 className="bento-value">{data.totalWords?.toLocaleString() || 0}</h3>
          </div>
        </div>

        <div className="bento-card">
          <div className="bento-icon-wrapper orange">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
            </svg>
          </div>
          <div className="bento-info">
            <p className="bento-label">Қолданылған тіл</p>
            <h3 className="bento-value">{data.languageData.length}</h3>
          </div>
        </div>

        <div className="bento-card">
          <div className="bento-icon-wrapper red">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <div className="bento-info">
            <p className="bento-label">Күндік рекорд</p>
            <h3 className="bento-value">
              {data.dailyData.reduce((max, d) => Math.max(max, d.count), 0)}
            </h3>
          </div>
        </div>
      </div>

      {/* 3. ДИАГРАММАЛАР */}
      <div className="bento-charts">
        
        {/* ЖАҢА: Қоңырау санаттары (Pie Chart) */}
        <div className="bento-chart-card">
          <h3 className="bento-chart-title">Қоңырау санаттары (AI Жіктеу)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={data.categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value" stroke="none">
                {data.categoryData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="bottom" height={20} iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#A3AED0' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* ЖАҢА: Тоналдық / Эмоция (Pie Chart) */}
        <div className="bento-chart-card">
          <h3 className="bento-chart-title">Тұтынушы эмоциясы (Sentiment)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={data.sentimentData} cx="50%" cy="50%" outerRadius={90} dataKey="value" stroke="none">
                {data.sentimentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={SENTIMENT_COLORS[entry.name] || COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="bottom" height={20} iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#A3AED0' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Ескі: Белсенділік динамикасы */}
        <div className="bento-chart-card wide">
          <div className="chart-header-flex">
            <h3 className="bento-chart-title">Белсенділік динамикасы</h3>
            <span className="badge">Соңғы 7 күн</span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4318FF" stopOpacity={1}/>
                  <stop offset="100%" stopColor="#4318FF" stopOpacity={0.2}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#A3AED0', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#A3AED0', fontSize: 12 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(67, 24, 255, 0.05)' }} />
              <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} barSize={35} />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
}

export default Analytics;