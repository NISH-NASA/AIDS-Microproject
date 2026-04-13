import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI, challengesAPI } from '../api';

function BarChart({ data }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 120, paddingBottom: 20, position: 'relative' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 11, color: '#888' }}>{d.value}%</span>
          <div style={{ width: '100%', background: '#1D9E75', borderRadius: '4px 4px 0 0', opacity: 0.8, height: `${(d.value / max) * 90}%`, minHeight: 4, transition: 'height .5s' }} />
          <span style={{ fontSize: 11, color: '#aaa', textAlign: 'center', lineHeight: 1.3 }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function StatCard({ label, value, sub, color = '#1D9E75' }) {
  return (
    <div style={S.statCard}>
      <div style={S.statLabel}>{label}</div>
      <div style={{ ...S.statVal, color }}>{value}</div>
      {sub && <div style={S.statSub}>{sub}</div>}
    </div>
  );
}

const TABS = ['Overview', 'Students', 'Challenges', 'Assign'];

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('Overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newChallenge, setNewChallenge] = useState({ title: '', description: '', category: 'planting', ecoPointsReward: 30, requiresPhoto: true });
  const [assigning, setAssigning] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState('');

  useEffect(() => {
    dashboardAPI.teacher().then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const assign = async () => {
    if (!newChallenge.title) return alert('Please enter a challenge title');
    setAssigning(true);
    try {
      await challengesAPI.create(newChallenge);
      setAssignSuccess(`"${newChallenge.title}" assigned to all students!`);
      setNewChallenge({ title: '', description: '', category: 'planting', ecoPointsReward: 30, requiresPhoto: true });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create challenge');
    } finally {
      setAssigning(false);
    }
  };

  const chartData = (data?.moduleBreakdown || []).map(m => ({
    label: m.moduleId.slice(-4),
    value: m.avgCompletion,
  }));

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <div style={S.title}>Teacher Dashboard</div>
          <div style={S.subtitle}>{user?.name} · {user?.school || 'GEEP'}</div>
        </div>
        <button style={S.logoutBtn} onClick={logout}>Sign out</button>
      </div>

      <div style={S.tabBar}>
        {TABS.map(t => (
          <button key={t} style={{ ...S.tab, ...(tab === t ? S.tabActive : {}) }} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div style={S.content}>
        {loading && <p style={{ color: '#888' }}>Loading dashboard…</p>}

        {/* ── Overview ── */}
        {!loading && tab === 'Overview' && data && (
          <div>
            <div style={S.grid4}>
              <StatCard label="Total students" value={data.summary.totalStudents} />
              <StatCard label="Active this week" value={data.summary.activeThisWeek} sub={`${Math.round((data.summary.activeThisWeek / data.summary.totalStudents) * 100)}% engagement`} color="#e67e22" />
              <StatCard label="Avg. Eco Points" value={data.summary.avgEcoPoints} color="#9b59b6" />
              <StatCard label="Submissions" value={data.summary.totalSubmissions} sub={`${data.summary.validatedSubmissions} validated`} color="#3498db" />
            </div>

            <div style={S.card}>
              <div style={S.cardTitle}>Module completion — class average (%)</div>
              {chartData.length > 0 ? <BarChart data={chartData} /> : <p style={{ color: '#aaa', fontSize: 14 }}>No module data yet</p>}
            </div>

            <div style={S.card}>
              <div style={S.cardTitle}>Top performers this week</div>
              {data.studentSummaries.slice(0, 5).map((s, i) => (
                <div key={s.id} style={S.stuRow}>
                  <span style={S.stuRank}>#{i + 1}</span>
                  <div style={S.stuAvatar}>{s.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</div>
                  <div style={S.stuInfo}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: '#aaa' }}>Lv {s.level} · {s.modulesCompleted} modules · {s.badgeCount} badges · {s.streak}🔥 streak</div>
                  </div>
                  <span style={S.stuPts}>{s.ecoPoints} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Students ── */}
        {!loading && tab === 'Students' && data && (
          <div style={S.card}>
            <div style={S.cardTitle}>All students — sorted by Eco Points</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={S.table}>
                <thead>
                  <tr style={S.thead}>
                    <th style={S.th}>Name</th>
                    <th style={S.th}>Eco Points</th>
                    <th style={S.th}>Level</th>
                    <th style={S.th}>Modules done</th>
                    <th style={S.th}>Badges</th>
                    <th style={S.th}>Streak</th>
                    <th style={S.th}>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {data.studentSummaries.map((s, i) => (
                    <tr key={s.id} style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                      <td style={S.td}>{s.name}</td>
                      <td style={{ ...S.td, color: '#1D9E75', fontWeight: 600 }}>{s.ecoPoints}</td>
                      <td style={S.td}>{s.level}</td>
                      <td style={S.td}>{s.modulesCompleted}</td>
                      <td style={S.td}>{s.badgeCount}</td>
                      <td style={S.td}>{s.streak} 🔥</td>
                      <td style={{ ...S.td, color: '#aaa', fontSize: 12 }}>{s.lastSeen ? new Date(s.lastSeen).toLocaleDateString('en-IN') : 'Never'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Challenges ── */}
        {!loading && tab === 'Challenges' && (
          <div style={S.card}>
            <div style={S.cardTitle}>Submission stats</div>
            {data && (
              <div style={S.grid4}>
                <StatCard label="Total submissions" value={data.summary.totalSubmissions} />
                <StatCard label="CNN validated" value={data.summary.validatedSubmissions} color="#1D9E75" />
                <StatCard label="Pending review" value={data.summary.totalSubmissions - data.summary.validatedSubmissions} color="#e67e22" />
                <StatCard label="Validation rate" value={`${data.summary.totalSubmissions > 0 ? Math.round((data.summary.validatedSubmissions / data.summary.totalSubmissions) * 100) : 0}%`} color="#9b59b6" />
              </div>
            )}
          </div>
        )}

        {/* ── Assign challenge ── */}
        {tab === 'Assign' && (
          <div style={S.card}>
            <div style={S.cardTitle}>Create & assign eco-challenge</div>
            <div style={S.formGrid}>
              <div style={S.field}>
                <label style={S.label}>Challenge title *</label>
                <input style={S.input} placeholder="e.g. Plant a sapling this week" value={newChallenge.title}
                  onChange={e => setNewChallenge(c => ({ ...c, title: e.target.value }))} />
              </div>
              <div style={S.field}>
                <label style={S.label}>Category</label>
                <select style={S.input} value={newChallenge.category} onChange={e => setNewChallenge(c => ({ ...c, category: e.target.value }))}>
                  <option value="planting">🌱 Planting</option>
                  <option value="clean_up">🗑️ Clean-up</option>
                  <option value="plastic_reduction">♻️ Plastic reduction</option>
                  <option value="energy_saving">⚡ Energy saving</option>
                  <option value="water_conservation">💧 Water conservation</option>
                  <option value="custom">📋 Custom</option>
                </select>
              </div>
              <div style={{ ...S.field, gridColumn: '1/-1' }}>
                <label style={S.label}>Description</label>
                <textarea style={{ ...S.input, height: 80, resize: 'vertical' }} placeholder="Instructions for students…" value={newChallenge.description}
                  onChange={e => setNewChallenge(c => ({ ...c, description: e.target.value }))} />
              </div>
              <div style={S.field}>
                <label style={S.label}>Eco Points reward</label>
                <input type="number" min="5" max="200" style={S.input} value={newChallenge.ecoPointsReward}
                  onChange={e => setNewChallenge(c => ({ ...c, ecoPointsReward: parseInt(e.target.value) }))} />
              </div>
              <div style={S.field}>
                <label style={S.label}>Requires photo evidence</label>
                <select style={S.input} value={newChallenge.requiresPhoto} onChange={e => setNewChallenge(c => ({ ...c, requiresPhoto: e.target.value === 'true' }))}>
                  <option value="true">Yes (CNN validated)</option>
                  <option value="false">No (self-reported)</option>
                </select>
              </div>
            </div>
            {assignSuccess && (
              <div style={{ padding: '10px 14px', background: '#e8f8f1', color: '#0F6E56', borderRadius: 8, fontSize: 14, marginBottom: 12 }}>
                ✓ {assignSuccess}
              </div>
            )}
            <button style={S.assignBtn} onClick={assign} disabled={assigning}>
              {assigning ? 'Assigning…' : `Assign to all students →`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const S = {
  page: { minHeight: '100vh', background: '#f5faf7' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: '#fff', borderBottom: '0.5px solid #e0e0e0' },
  title: { fontSize: 18, fontWeight: 600 },
  subtitle: { fontSize: 13, color: '#888', marginTop: 2 },
  logoutBtn: { padding: '6px 14px', border: '0.5px solid #ddd', borderRadius: 8, background: 'transparent', cursor: 'pointer', fontSize: 13, color: '#666' },
  tabBar: { display: 'flex', background: '#fff', borderBottom: '0.5px solid #e0e0e0' },
  tab: { padding: '12px 20px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14, color: '#888', borderBottom: '2px solid transparent' },
  tabActive: { color: '#1D9E75', borderColor: '#1D9E75', fontWeight: 500 },
  content: { padding: 16, maxWidth: 900, margin: '0 auto' },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginBottom: 14 },
  statCard: { background: '#fff', border: '0.5px solid #e8e8e8', borderRadius: 12, padding: 16 },
  statLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  statVal: { fontSize: 26, fontWeight: 700 },
  statSub: { fontSize: 11, color: '#aaa', marginTop: 2 },
  card: { background: '#fff', border: '0.5px solid #e8e8e8', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: 500, marginBottom: 14 },
  stuRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '0.5px solid #f0f0f0' },
  stuRank: { width: 24, fontSize: 13, color: '#aaa', textAlign: 'center', flexShrink: 0 },
  stuAvatar: { width: 34, height: 34, borderRadius: '50%', background: '#e8f8f1', color: '#0F6E56', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flexShrink: 0 },
  stuInfo: { flex: 1, minWidth: 0 },
  stuPts: { fontSize: 13, fontWeight: 600, color: '#1D9E75' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  thead: { background: '#f5faf7' },
  th: { padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#666', whiteSpace: 'nowrap' },
  td: { padding: '10px 12px', borderBottom: '0.5px solid #f0f0f0' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14, marginBottom: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 13, fontWeight: 500, color: '#444' },
  input: { padding: '9px 12px', border: '0.5px solid #ccc', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', width: '100%' },
  assignBtn: { padding: '12px 24px', background: '#1D9E75', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 500, cursor: 'pointer', width: '100%' },
};
