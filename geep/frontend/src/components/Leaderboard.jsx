import React, { useState, useEffect } from 'react';
import { leaderboardAPI } from '../api';
import { useAuth } from '../context/AuthContext';

const RANK_STYLES = [
  { bg: '#FAEEDA', color: '#854F0B', medal: '🥇' },
  { bg: '#F0F0F0', color: '#444',    medal: '🥈' },
  { bg: '#FDF0E0', color: '#8B5E1A', medal: '🥉' },
];

function Avatar({ name, size = 36 }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['#E1F5EE', '#E6F1FB', '#EEEDFE', '#FAEEDA', '#FAECE7'];
  const text = ['#0F6E56', '#185FA5', '#3C3489', '#854F0B', '#993C1D'];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: colors[idx], color: text[idx], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.35, fontWeight: 600, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [scope, setScope] = useState('class');
  const [data, setData] = useState([]);
  const [myPosition, setMyPosition] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    leaderboardAPI.get(scope, 20)
      .then(res => { setData(res.data.leaderboard); setMyPosition(res.data.myPosition); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [scope]);

  return (
    <div>
      <div style={S.scopeRow}>
        {['class', 'school'].map(s => (
          <button key={s} style={{ ...S.scopeBtn, ...(scope === s ? S.scopeActive : {}) }} onClick={() => setScope(s)}>
            {s === 'class' ? '🏫 Class' : '🏛️ School'}
          </button>
        ))}
      </div>

      {loading ? <p style={{ color: '#888', fontSize: 14, padding: 12 }}>Loading leaderboard…</p> : (
        <>
          {/* Top 3 podium */}
          {data.length >= 3 && (
            <div style={S.podium}>
              {[data[1], data[0], data[2]].map((entry, podiumIdx) => {
                const rank = podiumIdx === 1 ? 0 : podiumIdx === 0 ? 1 : 2;
                const heights = [100, 130, 80];
                const rs = RANK_STYLES[rank];
                return (
                  <div key={entry.rank} style={{ ...S.podiumCol, order: [2, 1, 3][podiumIdx] }}>
                    <Avatar name={entry.name} size={44} />
                    <div style={S.podiumName}>{entry.name.split(' ')[0]}</div>
                    <div style={S.podiumPts}>{entry.ecoPoints} pts</div>
                    <div style={{ ...S.podiumBlock, height: heights[podiumIdx], background: rs.bg }}>
                      <span style={{ fontSize: 22 }}>{rs.medal}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full list */}
          <div style={S.list}>
            {data.map((entry, i) => (
              <div key={i} style={{ ...S.row, ...(entry.isCurrentUser ? S.myRow : {}) }}>
                <span style={{ ...S.rank, color: i < 3 ? RANK_STYLES[i].color : '#999' }}>
                  {i < 3 ? RANK_STYLES[i].medal : `#${entry.rank}`}
                </span>
                <Avatar name={entry.name} size={32} />
                <div style={S.nameBlock}>
                  <span style={{ fontSize: 14, fontWeight: entry.isCurrentUser ? 600 : 400 }}>
                    {entry.name} {entry.isCurrentUser && <span style={{ fontSize: 11, color: '#1D9E75' }}>(you)</span>}
                  </span>
                  <span style={S.sub}>Level {entry.level} · {entry.badgeCount} badges</span>
                </div>
                <span style={S.pts}>{entry.ecoPoints} pts</span>
              </div>
            ))}

            {/* Show current user's position if outside top 20 */}
            {myPosition && (
              <>
                <div style={{ textAlign: 'center', fontSize: 12, color: '#bbb', padding: '6px 0' }}>· · ·</div>
                <div style={{ ...S.row, ...S.myRow }}>
                  <span style={S.rank}>#{myPosition.rank}</span>
                  <Avatar name={user.name} size={32} />
                  <div style={S.nameBlock}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{user.name} <span style={{ fontSize: 11, color: '#1D9E75' }}>(you)</span></span>
                    <span style={S.sub}>Level {myPosition.level}</span>
                  </div>
                  <span style={S.pts}>{myPosition.ecoPoints} pts</span>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const S = {
  scopeRow: { display: 'flex', gap: 8, marginBottom: 16 },
  scopeBtn: { padding: '7px 18px', border: '0.5px solid #ddd', borderRadius: 20, background: 'transparent', cursor: 'pointer', fontSize: 13, color: '#666' },
  scopeActive: { background: '#e8f8f1', color: '#0F6E56', border: '0.5px solid #1D9E75', fontWeight: 500 },
  podium: { display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 12, marginBottom: 24, padding: '0 8px' },
  podiumCol: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 100 },
  podiumName: { fontSize: 13, fontWeight: 500, textAlign: 'center' },
  podiumPts: { fontSize: 11, color: '#888' },
  podiumBlock: { width: '100%', borderRadius: '8px 8px 0 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 10 },
  list: { background: '#fff', border: '0.5px solid #ddd', borderRadius: 12, overflow: 'hidden' },
  row: { display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderBottom: '0.5px solid #f0f0f0' },
  myRow: { background: '#f0faf5' },
  rank: { width: 32, textAlign: 'center', fontSize: 14, fontWeight: 500, flexShrink: 0 },
  nameBlock: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 },
  sub: { fontSize: 11, color: '#aaa' },
  pts: { fontSize: 13, fontWeight: 600, color: '#1D9E75', flexShrink: 0 },
};
