import React, { useState, useEffect, useRef } from 'react';
import { challengesAPI } from '../api';

const STATUS_CONFIG = {
  pending:   { label: 'Pending',   color: '#888',   bg: '#f5f5f5' },
  validated: { label: 'Validated ✓', color: '#0F6E56', bg: '#e8f8f1' },
  rejected:  { label: 'Rejected',  color: '#c0392b', bg: '#fdf2f2' },
  skipped:   { label: 'Self-reported ✓', color: '#185FA5', bg: '#e6f1fb' },
};

const CATEGORY_ICONS = {
  planting: '🌱', clean_up: '🗑️', plastic_reduction: '♻️',
  energy_saving: '⚡', water_conservation: '💧', custom: '📋',
};

function ChallengeCard({ challenge, onSubmitted }) {
  const [expanded, setExpanded] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [wasteKg, setWasteKg] = useState('');
  const [days, setDays] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const fileRef = useRef();

  const sub = challenge.mySubmission;
  const status = sub ? STATUS_CONFIG[sub.cnnValidationStatus] || STATUS_CONFIG.pending : null;
  const isCompleted = sub?.cnnValidationStatus === 'validated' || sub?.cnnValidationStatus === 'skipped';
  const deadline = challenge.deadline ? new Date(challenge.deadline).toLocaleDateString('en-IN') : null;

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (file) fd.append('photo', file);
      if (wasteKg) fd.append('wasteKg', wasteKg);
      if (days) fd.append('days', days);
      const res = await challengesAPI.submit(challenge._id, fd);
      setResult(res.data);
      onSubmitted?.();
    } catch (err) {
      alert(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={S.card}>
      <div style={S.cardHeader} onClick={() => setExpanded(e => !e)}>
        <span style={S.icon}>{CATEGORY_ICONS[challenge.category] || '📋'}</span>
        <div style={S.cardInfo}>
          <div style={S.cardTitle}>{challenge.title}</div>
          <div style={S.cardMeta}>
            +{challenge.ecoPointsReward} Eco Points
            {challenge.cnnValidationEnabled && ' · CNN validated'}
            {deadline && ` · Due ${deadline}`}
          </div>
        </div>
        {status
          ? <span style={{ ...S.badge, background: status.bg, color: status.color }}>{status.label}</span>
          : <span style={{ ...S.badge, background: '#f0faf5', color: '#1D9E75' }}>Open</span>}
        <span style={{ fontSize: 12, color: '#bbb', marginLeft: 8 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={S.body}>
          <p style={S.desc}>{challenge.description}</p>

          {result ? (
            <div style={{ padding: '12px 14px', background: result.cnnResult.status === 'validated' ? '#e8f8f1' : '#fdf2f2', borderRadius: 10, fontSize: 14 }}>
              <strong>{result.cnnResult.status === 'validated' ? '✓ Validated!' : '⏳ Under Review'}</strong>
              <br />
              {result.cnnResult.message}
              {result.pointsEarned > 0 && <span style={{ color: '#1D9E75', fontWeight: 600 }}> +{result.pointsEarned} pts credited!</span>}
            </div>
          ) : isCompleted ? (
            <div style={{ padding: '10px 14px', background: '#e8f8f1', borderRadius: 10, fontSize: 14, color: '#0F6E56' }}>
              ✓ Challenge completed. {sub.ecoPointsAwarded} pts earned.
            </div>
          ) : (
            <div style={S.uploadArea}>
              {challenge.requiresPhoto && (
                <>
                  <div style={S.uploadBox} onClick={() => fileRef.current.click()}>
                    {preview
                      ? <img src={preview} alt="preview" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />
                      : <><div style={{ fontSize: 32 }}>📷</div><p style={{ fontSize: 13, color: '#888', margin: '6px 0 0' }}>Click to attach photo evidence</p></>}
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
                </>
              )}
              {challenge.category === 'clean_up' && (
                <div style={S.extraInput}>
                  <label style={S.label}>Waste collected (kg)</label>
                  <input type="number" min="0" step="0.1" placeholder="e.g. 2.5" value={wasteKg}
                    onChange={e => setWasteKg(e.target.value)} style={S.input} />
                </div>
              )}
              {challenge.category === 'plastic_reduction' && (
                <div style={S.extraInput}>
                  <label style={S.label}>Days of plastic reduction</label>
                  <input type="number" min="1" max="30" placeholder="e.g. 3" value={days}
                    onChange={e => setDays(e.target.value)} style={S.input} />
                </div>
              )}
              <button style={S.submitBtn} onClick={submit} disabled={submitting || (challenge.requiresPhoto && !file && !challenge.allowSelfReport)}>
                {submitting ? 'Submitting & validating…' : challenge.requiresPhoto ? 'Submit Photo for CNN Validation' : 'Mark as Complete'}
              </button>
              {challenge.cnnValidationEnabled && (
                <p style={{ fontSize: 11, color: '#aaa', textAlign: 'center', marginTop: 6 }}>
                  Photo will be verified by CNN image classifier (91.4% accuracy)
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EcoChallenges() {
  const [challenges, setChallenges] = useState([]);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await challengesAPI.list();
      setChallenges(res.data.challenges);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <p style={{ padding: 20, color: '#888' }}>Loading challenges…</p>;

  const completedCount = challenges.filter(c => c.mySubmission?.cnnValidationStatus === 'validated' || c.mySubmission?.cnnValidationStatus === 'skipped').length;

  return (
    <div>
      <div style={S.statsRow}>
        <div style={S.stat}><div style={S.statNum}>{challenges.length}</div><div style={S.statLabel}>Active challenges</div></div>
        <div style={S.stat}><div style={{ ...S.statNum, color: '#1D9E75' }}>{completedCount}</div><div style={S.statLabel}>Completed</div></div>
        <div style={S.stat}><div style={S.statNum}>{challenges.length - completedCount}</div><div style={S.statLabel}>Remaining</div></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {challenges.map(c => <ChallengeCard key={c._id} challenge={c} onSubmitted={load} />)}
        {challenges.length === 0 && <p style={{ color: '#888', fontSize: 14 }}>No active challenges right now. Check back soon!</p>}
      </div>
    </div>
  );
}

const S = {
  card: { background: '#fff', border: '0.5px solid #ddd', borderRadius: 12, overflow: 'hidden' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', cursor: 'pointer', userSelect: 'none' },
  icon: { fontSize: 26, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0faf5', borderRadius: 10, flexShrink: 0 },
  cardInfo: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: 15, fontWeight: 500 },
  cardMeta: { fontSize: 12, color: '#888', marginTop: 2 },
  badge: { fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 20, flexShrink: 0 },
  body: { padding: '0 16px 16px', borderTop: '0.5px solid #eee' },
  desc: { fontSize: 14, color: '#555', lineHeight: 1.6, margin: '12px 0' },
  uploadArea: { display: 'flex', flexDirection: 'column', gap: 10 },
  uploadBox: { border: '1.5px dashed #ccc', borderRadius: 10, padding: 20, textAlign: 'center', cursor: 'pointer', background: '#fafafa' },
  extraInput: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: { fontSize: 13, color: '#555', fontWeight: 500 },
  input: { padding: '8px 12px', border: '0.5px solid #ccc', borderRadius: 8, fontSize: 14 },
  submitBtn: { padding: '11px 0', background: '#1D9E75', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer', width: '100%' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 },
  stat: { background: '#f5f5f5', borderRadius: 10, padding: '12px 14px', textAlign: 'center' },
  statNum: { fontSize: 24, fontWeight: 600 },
  statLabel: { fontSize: 12, color: '#888', marginTop: 2 },
};
