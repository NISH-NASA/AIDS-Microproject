import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', school: '', grade: '9', language: 'en' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>🌿 GEEP</div>
        <p style={styles.sub}>Gamified Environmental Education Platform</p>

        <div style={styles.tabs}>
          {['login', 'register'].map(m => (
            <button key={m} style={{ ...styles.tab, ...(mode === m ? styles.tabActive : {}) }}
              onClick={() => { setMode(m); setError(''); }}>
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={styles.form}>
          {mode === 'register' && (
            <>
              <input style={styles.input} name="name" placeholder="Full name" value={form.name} onChange={handle} required />
              <select style={styles.input} name="role" value={form.role} onChange={handle}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
              <input style={styles.input} name="school" placeholder="School / College name" value={form.school} onChange={handle} />
              {form.role === 'student' && (
                <select style={styles.input} name="grade" value={form.grade} onChange={handle}>
                  {['6','7','8','9','10','11','12','UG'].map(g => <option key={g}>{g}</option>)}
                </select>
              )}
              <select style={styles.input} name="language" value={form.language} onChange={handle}>
                <option value="en">English</option>
                <option value="hi">हिंदी</option>
                <option value="pa">ਪੰਜਾਬੀ</option>
              </select>
            </>
          )}
          <input style={styles.input} name="email" type="email" placeholder="Email address" value={form.email} onChange={handle} required />
          <input style={styles.input} name="password" type="password" placeholder="Password" value={form.password} onChange={handle} required />

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={styles.sdg}>
          <span style={styles.sdgBadge}>SDG 4</span>
          <span style={styles.sdgBadge}>SDG 13</span>
          <span style={{ fontSize: 12, color: '#888', marginLeft: 8 }}>SIH 2025 · PS ID: SIH25009</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0faf5', padding: 16 },
  card: { background: '#fff', borderRadius: 16, border: '0.5px solid #d0e8dc', padding: '32px 28px', width: '100%', maxWidth: 400 },
  logo: { fontSize: 28, fontWeight: 600, color: '#1D9E75', textAlign: 'center' },
  sub: { fontSize: 13, color: '#666', textAlign: 'center', marginTop: 4, marginBottom: 24 },
  tabs: { display: 'flex', gap: 4, background: '#f5f5f5', borderRadius: 10, padding: 4, marginBottom: 20 },
  tab: { flex: 1, padding: '8px 0', border: 'none', background: 'transparent', borderRadius: 8, fontSize: 14, cursor: 'pointer', color: '#666' },
  tabActive: { background: '#fff', color: '#1D9E75', fontWeight: 500, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  form: { display: 'flex', flexDirection: 'column', gap: 12 },
  input: { padding: '10px 12px', borderRadius: 8, border: '0.5px solid #ccc', fontSize: 14, outline: 'none', width: '100%' },
  error: { fontSize: 13, color: '#c0392b', background: '#fdf2f2', padding: '8px 12px', borderRadius: 8, margin: 0 },
  btn: { padding: '11px 0', background: '#1D9E75', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 500, cursor: 'pointer', marginTop: 4 },
  sdg: { display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 6, flexWrap: 'wrap' },
  sdgBadge: { background: '#e8f8f1', color: '#0F6E56', fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: '0.5px solid #9fcebf' },
};
