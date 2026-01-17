const API_URL = import.meta.env.VITE_API_URL || '/api';

// Get user email from localStorage for prototype auth
function getUserEmail() {
  return localStorage.getItem('subcal_user_email');
}

export function setUserEmail(email) {
  localStorage.setItem('subcal_user_email', email);
}

export function clearUserEmail() {
  localStorage.removeItem('subcal_user_email');
}

async function request(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const userEmail = getUserEmail();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (userEmail) {
    headers['X-User-Email'] = userEmail;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

export const api = {
  get: (endpoint) => request(endpoint),
  post: (endpoint, data) => request(endpoint, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  put: (endpoint, data) => request(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  delete: (endpoint) => request(endpoint, {
    method: 'DELETE'
  })
};

// API helpers
export const userApi = {
  signup: (email) => api.post('/users/signup', { email }),
  me: () => api.get('/users/me'),
  updateSettings: (settings) => api.put('/users/settings', settings)
};

export const calendarApi = {
  getMonth: (month) => api.get(`/calendar${month ? `?month=${month}` : ''}`),
  getDay: (date) => api.get(`/calendar/day?date=${date}`),
  getUpcoming: (days = 30) => api.get(`/calendar/upcoming?days=${days}`)
};

export const subscriptionApi = {
  list: (status) => api.get(`/subscriptions${status ? `?status=${status}` : ''}`),
  get: (id) => api.get(`/subscriptions/${id}`),
  confirm: (id) => api.post(`/subscriptions/${id}/confirm`),
  hide: (id) => api.post(`/subscriptions/${id}/hide`),
  update: (id, data) => api.put(`/subscriptions/${id}`, data)
};

export const receiptApi = {
  list: (status, limit) => api.get(`/receipts?${new URLSearchParams({ status, limit }).toString()}`),
  get: (id) => api.get(`/receipts/${id}`),
  reparse: (id) => api.post(`/receipts/${id}/reparse`)
};
