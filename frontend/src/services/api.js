import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('pf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('pf_token');
      localStorage.removeItem('pf_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
  searchUsers: (q) => API.get(`/auth/users/search?q=${q}`),
};

// ── Projects ──────────────────────────────────────────────────────────────────
export const projectAPI = {
  getAll: () => API.get('/projects'),
  getOne: (id) => API.get(`/projects/${id}`),
  create: (data) => API.post('/projects', data),
  update: (id, data) => API.put(`/projects/${id}`, data),
  delete: (id) => API.delete(`/projects/${id}`),
  addMember: (id, data) => API.post(`/projects/${id}/members`, data),
  removeMember: (id, userId) => API.delete(`/projects/${id}/members/${userId}`),
  createBoard: (id, data) => API.post(`/projects/${id}/boards`, data),
  deleteBoard: (projectId, boardId) => API.delete(`/projects/${projectId}/boards/${boardId}`),
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const taskAPI = {
  getOne: (id) => API.get(`/tasks/${id}`),
  create: (data) => API.post('/tasks', data),
  update: (id, data) => API.put(`/tasks/${id}`, data),
  delete: (id) => API.delete(`/tasks/${id}`),
  assign: (id, data) => API.post(`/tasks/${id}/assign`, data),
  move: (id, data) => API.put(`/tasks/${id}/move`, data),
};

// ── Comments ──────────────────────────────────────────────────────────────────
export const commentAPI = {
  create: (data) => API.post('/comments', data),
  update: (id, data) => API.put(`/comments/${id}`, data),
  delete: (id) => API.delete(`/comments/${id}`),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationAPI = {
  getAll: () => API.get('/notifications'),
  markRead: (id) => API.put(`/notifications/${id}/read`),
  markAllRead: () => API.put('/notifications/read-all'),
  delete: (id) => API.delete(`/notifications/${id}`),
};

// ── AI ────────────────────────────────────────────────────────────────────────
export const aiAPI = {
  suggestPriority: (data) => API.post('/ai/suggest-priority', data),
  generateDescription: (data) => API.post('/ai/generate-description', data),
  summarizeComments: (taskId) => API.post(`/ai/summarize-comments/${taskId}`),
  suggestNextSteps: (data) => API.post('/ai/suggest-next-steps', data),
  analyzeTask: (taskId) => API.post(`/ai/analyze-task/${taskId}`),
};

export default API;
