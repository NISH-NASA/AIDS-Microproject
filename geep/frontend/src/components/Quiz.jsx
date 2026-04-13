import React, { useState } from 'react';
import { modulesAPI } from '../api';

export default function Quiz({ module, level, onComplete }) {
  const questions = level.questions || [];
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const q = questions[current];
  const total = questions.length;

  const choose = (idx) => {
    if (feedback) return;
    setSelected(idx);
    const correct = idx === q.correctIndex;
    setFeedback({ correct, explanation: q.explanation, correctIndex: q.correctIndex });
  };

  const next = () => {
    const newAnswers = [...answers, selected];
    if (current + 1 < total) {
      setAnswers(newAnswers);
      setCurrent(c => c + 1);
      setSelected(null);
      setFeedback(null);
    } else {
      submitQuiz(newAnswers);
    }
  };

  const submitQuiz = async (finalAnswers) => {
    setSubmitting(true);
    try {
      const res = await modulesAPI.submitQuiz(module._id, level.levelNumber, finalAnswers);
      setResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div style={S.resultBox}>
        <div style={S.resultEmoji}>{result.percentage >= 60 ? '🎉' : '📚'}</div>
        <h2 style={S.resultTitle}>{result.passed ? 'Level Complete!' : 'Try Again'}</h2>
        <div style={S.scoreBig}>{result.score}/{total}</div>
        <p style={S.scoreSubtext}>{result.percentage}% correct · {result.pointsEarned > 0 ? `+${result.pointsEarned} Eco Points earned!` : 'Score 60%+ to earn points'}</p>
        <div style={S.feedbackList}>
          {result.feedback.map((f, i) => (
            <div key={i} style={{ ...S.feedbackItem, borderLeft: `3px solid ${f.correct ? '#1D9E75' : '#e74c3c'}` }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: f.correct ? '#1D9E75' : '#c0392b' }}>{f.correct ? '✓' : '✗'}</span>
              <div>
                <p style={S.feedbackQ}>{f.question}</p>
                {!f.correct && <p style={S.feedbackExp}>{f.explanation}</p>}
              </div>
            </div>
          ))}
        </div>
        <button style={S.btn} onClick={() => onComplete(result)}>
          {result.passed ? 'Continue →' : 'Retry Quiz'}
        </button>
      </div>
    );
  }

  return (
    <div style={S.container}>
      <div style={S.header}>
        <span style={S.moduleTag}>{module.title} · Level {level.levelNumber}</span>
        <span style={S.progress}>{current + 1} / {total}</span>
      </div>
      <div style={S.progressBar}>
        <div style={{ ...S.progressFill, width: `${((current) / total) * 100}%` }} />
      </div>
      <p style={S.question}>{q.text}</p>
      <div style={S.options}>
        {q.options.map((opt, i) => {
          let bg = '#fff';
          let border = '0.5px solid #ccc';
          if (feedback) {
            if (i === q.correctIndex) { bg = '#e8f8f1'; border = '1.5px solid #1D9E75'; }
            else if (i === selected && !feedback.correct) { bg = '#fdf2f2'; border = '1.5px solid #e74c3c'; }
          } else if (i === selected) {
            bg = '#e8f8f1'; border = '1.5px solid #1D9E75';
          }
          return (
            <button key={i} style={{ ...S.option, background: bg, border }}
              onClick={() => choose(i)}>
              <span style={S.optLetter}>{String.fromCharCode(65 + i)}</span>
              {opt}
            </button>
          );
        })}
      </div>
      {feedback && (
        <div style={{ ...S.feedbackBanner, background: feedback.correct ? '#e8f8f1' : '#fdf2f2', borderColor: feedback.correct ? '#1D9E75' : '#e74c3c' }}>
          <span style={{ fontWeight: 500, color: feedback.correct ? '#0F6E56' : '#c0392b' }}>
            {feedback.correct ? '✓ Correct!' : '✗ Incorrect'}
          </span>
          {feedback.explanation && <span style={{ fontSize: 13, color: '#444', marginLeft: 8 }}>{feedback.explanation}</span>}
        </div>
      )}
      <div style={S.footer}>
        <span style={{ fontSize: 13, color: '#999' }}>+{q.points || 20} pts if correct</span>
        {feedback && (
          <button style={S.btn} onClick={next} disabled={submitting}>
            {submitting ? 'Submitting…' : current + 1 < total ? 'Next →' : 'Finish Quiz'}
          </button>
        )}
      </div>
    </div>
  );
}

const S = {
  container: { background: '#fff', borderRadius: 14, border: '0.5px solid #ddd', padding: '20px 22px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  moduleTag: { fontSize: 12, color: '#1D9E75', fontWeight: 500 },
  progress: { fontSize: 12, color: '#999' },
  progressBar: { height: 5, background: '#eee', borderRadius: 3, marginBottom: 20, overflow: 'hidden' },
  progressFill: { height: '100%', background: '#1D9E75', borderRadius: 3, transition: 'width .3s' },
  question: { fontSize: 16, fontWeight: 500, lineHeight: 1.6, marginBottom: 20, color: '#222' },
  options: { display: 'flex', flexDirection: 'column', gap: 10 },
  option: { display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 10, cursor: 'pointer', fontSize: 14, textAlign: 'left', transition: 'background .15s' },
  optLetter: { width: 24, height: 24, borderRadius: '50%', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flexShrink: 0 },
  feedbackBanner: { marginTop: 14, padding: '10px 14px', borderRadius: 8, border: '0.5px solid', fontSize: 14 },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  btn: { padding: '9px 22px', background: '#1D9E75', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer' },
  resultBox: { background: '#fff', borderRadius: 14, border: '0.5px solid #ddd', padding: '28px 22px', textAlign: 'center' },
  resultEmoji: { fontSize: 48, marginBottom: 10 },
  resultTitle: { fontSize: 20, fontWeight: 600, margin: '0 0 8px' },
  scoreBig: { fontSize: 44, fontWeight: 700, color: '#1D9E75' },
  scoreSubtext: { fontSize: 14, color: '#666', margin: '6px 0 20px' },
  feedbackList: { textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 },
  feedbackItem: { display: 'flex', gap: 10, padding: '8px 12px', background: '#fafafa', borderRadius: 8 },
  feedbackQ: { fontSize: 13, fontWeight: 500, margin: 0 },
  feedbackExp: { fontSize: 12, color: '#666', margin: '3px 0 0' },
};
