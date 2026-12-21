import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

const TOKEN_KEY = 'bloodbridge.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Unable to reach the server.';
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      tokenStore.clear();
    }
    return Promise.reject(Object.assign(new Error(message), {
      response: error.response,
      status: error.response?.status,
    }));
  },
);

/* ── Auth ───────────────────────────────────────────────────────────────── */
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  logout: () => api.post('/auth/logout'),
};

/* ── Donors ─────────────────────────────────────────────────────────────── */
export const donorApi = {
  search: (params) => api.get('/donors', { params }),
  recent: () => api.get('/donors/recent'),
  get: (id) => api.get(`/donors/${id}`),
  mine: () => api.get('/donors/me/profile'),
  create: (data) => api.post('/donors', data),
  update: (id, data) => api.put(`/donors/${id}`, data),
  availability: (isAvailable) => api.patch('/donors/availability', { isAvailable }),
  contact: (id) => api.get(`/donors/${id}/contact`),
  requestContact: (id) => api.post(`/donors/${id}/contact-request`),
};

/* ── Requests ───────────────────────────────────────────────────────────── */
export const requestApi = {
  create: (data) => api.post('/requests', data),
  list: (params) => api.get('/requests', { params }),
  get: (id) => api.get(`/requests/${id}`),
  update: (id, data) => api.put(`/requests/${id}`, data),
  updateStatus: (id, data) => api.patch(`/requests/${id}/status`, data),
  track: (requestId) => api.get(`/requests/track/${requestId}`),
  public: (params) => api.get('/requests/public', { params }),
};

/* ── Testimonials ───────────────────────────────────────────────────────── */
export const testimonialApi = {
  list: (params) => api.get('/testimonials', { params }),
  mine: () => api.get('/testimonials/mine'),
  create: (quoteOrPayload) =>
    api.post('/testimonials', {
      quote: typeof quoteOrPayload === 'string' ? quoteOrPayload : quoteOrPayload?.quote,
    }),
};

/* ── Notifications ──────────────────────────────────────────────────────── */
export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  read: (id) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.patch('/notifications/read-all'),
};

/* ── Stats / Admin ──────────────────────────────────────────────────────── */
export const statsApi = {
  get: () => api.get('/stats'),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params) => api.get('/admin/users', { params }),
  donors: (params) => api.get('/admin/donors', { params }),
  requests: (params) => api.get('/admin/requests', { params }),
  messages: (params) => api.get('/admin/messages', { params }),
  testimonials: (params) => api.get('/admin/testimonials', { params }),
  updateTestimonial: (id, status) => api.patch(`/admin/testimonials/${id}`, { status }),
  markMessageRead: (id) => api.patch(`/admin/messages/${id}/read`),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  verifyDonor: (id, verificationStatus) =>
    api.patch(`/admin/donors/${id}`, { verificationStatus }),
  flagRequest: (id) => api.patch(`/admin/requests/${id}/status`, { status: 'flagged' }),
  exportUrl: (type) => `${baseURL}/admin/export?type=${type}`,
};
