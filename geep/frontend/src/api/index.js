import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('geep_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('geep_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  update: (data) => api.patch('/auth/me', data),
};

// ── Modules ───────────────────────────────────────────────────────────────
export const modulesAPI = {
  list: () => api.get('/modules'),
  get: (id) => api.get(`/modules/${id}`),
  submitQuiz: (moduleId, levelNumber, answers) =>
    api.post(`/modules/${moduleId}/submit-quiz`, { levelNumber, answers }),
  recommend: () => api.get('/modules/me/recommend'),
};

// ── Challenges ────────────────────────────────────────────────────────────
export const challengesAPI = {
  list: () => api.get('/challenges'),
  submit: (challengeId, formData) =>
    api.post(`/challenges/${challengeId}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  impact: (id) => api.get(`/challenges/${id}/impact`),
  create: (data) => api.post('/challenges', data),
};

// ── Leaderboard ───────────────────────────────────────────────────────────
export const leaderboardAPI = {
  get: (scope = 'class', limit = 20) => api.get(`/leaderboard?scope=${scope}&limit=${limit}`),
};

// ── Dashboard ────────────────────────────────────────────────────────────
export const dashboardAPI = {
  student: () => api.get('/dashboard/student'),
  teacher: () => api.get('/dashboard/teacher'),
};

export default api;
