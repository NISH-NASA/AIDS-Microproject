import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI, modulesAPI } from '../api';
import Quiz from '../components/Quiz';
import EcoChallenges from '../components/EcoChallenges';
import Leaderboard from '../components/Leaderboard';

const TABS = ['Dashboard', 'Modules', 'Challenges', 'Leaderboard', 'Badges'];

function ProgressRing({ percent, size = 64, stroke = 6, color = '#1D9E75' }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percent / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eee" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset .5s' }} />
    </svg>
  );
}

function ModuleCard({ mod, onStartQuiz }) {
  const p = mod.progress?.percentComplete || 0;
  const COLORS = { climate_change: '#e74c3c', biodiversity: '#27ae60', energy: '#f39c12', waste_management: '#3498db', water: '#2980b9' };
  const color = COLORS[mod.category] || '#1D9E75';
  return (
    <div style={S.moduleCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 24, marginBottom: 6 }}>{mod.icon || '🌿'}</div>
          <div style={S.modTitle}>{mod.title}</div>
          <div style={S.modSub}>{mod.levels?.length || 0} levels · {mod.category.replace('_', ' ')}</div>
        </div>
        <ProgressRing percent={p} size={56} color={color} />
      </div>
      <div style={S.progressBar}><div style={{ ...S.progressFill, width: `${p}%`, background: color }} /></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
        <span style={{ fontSize: 12, color: '#999' }}>{p}% complete</span>
        <button style={{ ...S.smallBtn, borderColor: color, color }} onClick={() => onStartQuiz(mod)}>
          {p === 0 ? 'Start' : p === 100 ? 'Review' : 'Continue'} →
        </button>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('Dashboard');
  const [stats, setStats] = useState(null);
  const [modules, setModules] = useState([]);
  const [activeModule, setActiveModule] = useState(null);
  const [activeLevel, setActiveLevel] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    dashboardAPI.student().then(r => setStats(r.data)).catch(console.error).finally(() => setLoadingStats(false));
    modulesAPI.list().then(r => setModules(r.data.modules)).catch(console.error);
  }, []);

  const startQuiz = (mod) => {
    const nextLevel = mod.levels?.[mod.progress?.completedLevels?.length || 0] || mod.levels?.[0];
    if (!nextLevel) return;
    setActiveModule(mod);
    setActiveLevel(nextLevel);
    setTab('Quiz');
  };

  const onQuizComplete = (result) => {
    if (result.passed) {
      modulesAPI.list().then(r => setModules(r.data.modules)).catch(console.error);
      dashboardAPI.student().then(r => setStats(r.data)).catch(console.error);
    }
    setActiveModule(null);
    setActiveLevel(null);
    setTab('Modules');
  };

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <div style={S.greeting}>Hi, {user?.name?.split(' ')[0]} 👋</div>
          <div style={S.headerSub}>{user?.school || 'GEEP Student'} · Level {user?.level || 1}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={S.ptsBadge}>🌿 {user?.ecoPoints || 0} pts</div>
          <button style={S.logoutBtn} onClick={logout}>Sign out</button>
        </div>
      </div>

      {/* Tab bar */}
      <div style={S.tabBar}>
        {TABS.map(t => (
          <button key={t} style={{ ...S.tab, ...(tab === t ? S.tabActive : {}) }}
            onClick={() => { setTab(t); setActiveModule(null); }}>
            {t}
          </button>
        ))}
      </div>

      <div style={S.content}>

        {/* ── Dashboard tab ── */}
        {tab === 'Dashboard' && (
          <div>
            <div style={S.grid4}>
              {[
                { label: 'Eco Points', val: stats?.ecoPoints ?? user?.ecoPoints ?? 0, color: '#1D9E75' },
                { label: 'Level', val: stats?.level ?? user?.level ?? 1, color: '#e67e22' },
                { label: 'Day Streak', val: stats?.streak ?? 0, color: '#9b59b6' },
                { label: 'Challenges Done', val: stats?.challengesCompleted ?? 0, color: '#3498db' },
              ].map(m => (
                <div key={m.label} style={S.metricCard}>
                  <div style={S.metricLabel}>{m.label}</div>
                  <div style={{ ...S.metricVal, color: m.color }}>{loadingStats ? '…' : m.val}</div>
                </div>
              ))}
            </div>

            {/* Real-world impact */}
            {stats?.impactTotals && (
              <div style={S.card}>
                <div style={S.cardTitle}>Your real-world impact 🌍</div>
                <div style={S.impactGrid}>
                  <div style={S.impactItem}><span style={S.impactNum}>{stats.impactTotals.treesPlanted}</span><span style={S.impactLabel}>Trees planted</span></div>
                  <div style={S.impactItem}><span style={S.impactNum}>{stats.impactTotals.wasteCollectedKg}kg</span><span style={S.impactLabel}>Waste collected</span></div>
                  <div style={S.impactItem}><span style={S.impactNum}>{stats.impactTotals.plasticReductionDays}</span><span style={S.impactLabel}>Plastic-free days</span></div>
                </div>
              </div>
            )}

            {/* Recent badges */}
            {user?.badges?.length > 0 && (
              <div style={S.card}>
                <div style={S.cardTitle}>Recent badges</div>
                <div style={S.badgeRow}>
                  {user.badges.slice(-4).map((b, i) => (
                    <div key={i} style={S.badgeChip}>
                      <span style={{ fontSize: 20 }}>{b.icon || '🏅'}</span>
                      <span style={{ fontSize: 11 }}>{b.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI recommendation */}
            <div style={{ ...S.card, background: '#f0faf5', border: '0.5px solid #b2dcc8' }}>
              <div style={{ fontSize: 13, color: '#0F6E56', fontWeight: 500, marginBottom: 4 }}>🤖 AI recommendation</div>
              <p style={{ fontSize: 14, color: '#333', margin: 0 }}>
                Based on your progress, we recommend continuing <strong>Biodiversity</strong> next — it pairs well with your completed Climate Change module.
              </p>
              <button style={{ ...S.smallBtn, marginTop: 10, color: '#1D9E75', borderColor: '#1D9E75' }}
                onClick={() => setTab('Modules')}>View modules →</button>
            </div>
          </div>
        )}

        {/* ── Modules tab ── */}
        {tab === 'Modules' && !activeModule && (
          <div>
            <div style={S.sectionHead}>Environmental learning modules</div>
            <div style={S.modulesGrid}>
              {modules.map(m => <ModuleCard key={m._id} mod={m} onStartQuiz={startQuiz} />)}
              {modules.length === 0 && <p style={{ color: '#888', fontSize: 14 }}>Loading modules…</p>}
            </div>
          </div>
        )}

        {/* ── Quiz tab (inline) ── */}
        {(tab === 'Modules' || tab === 'Quiz') && activeModule && activeLevel && (
          <div>
            <button style={S.backBtn} onClick={() => { setActiveModule(null); setActiveLevel(null); setTab('Modules'); }}>← Back to modules</button>
            <Quiz module={activeModule} level={activeLevel} onComplete={onQuizComplete} />
          </div>
        )}

        {/* ── Challenges tab ── */}
        {tab === 'Challenges' && <EcoChallenges />}

        {/* ── Leaderboard tab ── */}
        {tab === 'Leaderboard' && <Leaderboard />}

        {/* ── Badges tab ── */}
        {tab === 'Badges' && (
          <div>
            <div style={S.sectionHead}>Your badges</div>
            <div style={S.badgesGrid}>
              {(user?.badges || []).map((b, i) => (
                <div key={i} style={S.bigBadge}>
                  <div style={{ fontSize: 36 }}>{b.icon || '🏅'}</div>
                  <div style={{ fontSize: 14, fontWeight: 500, marginTop: 8 }}>{b.name}</div>
                  <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>{b.description || 'Achievement unlocked'}</div>
                  <div style={{ fontSize: 10, color: '#bbb', marginTop: 4 }}>{new Date(b.earnedAt).toLocaleDateString('en-IN')}</div>
                </div>
              ))}
              {(user?.badges || []).length === 0 && (
                <p style={{ color: '#888', fontSize: 14, gridColumn: '1/-1' }}>No badges yet. Complete modules and eco-challenges to earn badges!</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const S = {
  page: { minHeight: '100vh', background: '#f5faf7', fontFamily: 'sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: '#fff', borderBottom: '0.5px solid #e0e0e0', flexWrap: 'wrap', gap: 10 },
  greeting: { fontSize: 18, fontWeight: 600, color: '#1a1a1a' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  ptsBadge: { background: '#e8f8f1', color: '#0F6E56', fontSize: 13, fontWeight: 600, padding: '6px 14px', borderRadius: 20 },
  logoutBtn: { padding: '6px 14px', border: '0.5px solid #ddd', borderRadius: 8, background: 'transparent', cursor: 'pointer', fontSize: 13, color: '#666' },
  tabBar: { display: 'flex', gap: 0, background: '#fff', borderBottom: '0.5px solid #e0e0e0', overflowX: 'auto' },
  tab: { padding: '12px 18px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14, color: '#888', borderBottom: '2px solid transparent', whiteSpace: 'nowrap', flexShrink: 0 },
  tabActive: { color: '#1D9E75', borderColor: '#1D9E75', fontWeight: 500 },
  content: { padding: 16, maxWidth: 860, margin: '0 auto' },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10, marginBottom: 14 },
  metricCard: { background: '#fff', border: '0.5px solid #e8e8e8', borderRadius: 12, padding: '14px 16px' },
  metricLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  metricVal: { fontSize: 26, fontWeight: 700 },
  card: { background: '#fff', border: '0.5px solid #e8e8e8', borderRadius: 12, padding: '16px', marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: 500, marginBottom: 12 },
  impactGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 },
  impactItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  impactNum: { fontSize: 24, fontWeight: 700, color: '#1D9E75' },
  impactLabel: { fontSize: 11, color: '#888', textAlign: 'center' },
  badgeRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  badgeChip: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, background: '#f5faf7', borderRadius: 10, padding: '10px 14px', fontSize: 12, textAlign: 'center' },
  sectionHead: { fontSize: 16, fontWeight: 500, marginBottom: 14, color: '#333' },
  modulesGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 },
  moduleCard: { background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 14, padding: '16px' },
  modTitle: { fontSize: 15, fontWeight: 500, marginBottom: 2 },
  modSub: { fontSize: 12, color: '#999' },
  progressBar: { height: 5, background: '#eee', borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, transition: 'width .4s' },
  smallBtn: { padding: '6px 14px', background: 'transparent', border: '0.5px solid #ccc', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 },
  backBtn: { background: 'none', border: 'none', color: '#1D9E75', cursor: 'pointer', fontSize: 14, marginBottom: 12, padding: 0, fontWeight: 500 },
  badgesGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12 },
  bigBadge: { background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 14, padding: 18, textAlign: 'center' },
};
