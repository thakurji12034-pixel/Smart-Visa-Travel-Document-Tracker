import api from './client.js';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  adminLogin: (payload) => api.post('/auth/admin/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
};

export const docApi = {
  dashboard: () => api.get('/documents/dashboard').then((r) => r.data),
  list: (params) => api.get('/documents', { params }).then((r) => r.data),
  createPassport: (payload) => api.post('/documents/passports', payload).then((r) => r.data),
  updatePassport: (id, payload) => api.put(`/documents/passports/${id}`, payload).then((r) => r.data),
  createVisa: (payload) => api.post('/documents/visas', payload).then((r) => r.data),
  updateVisa: (id, payload) => api.put(`/documents/visas/${id}`, payload).then((r) => r.data),
  createInsurance: (payload) => api.post('/documents/insurances', payload).then((r) => r.data),
  updateInsurance: (id, payload) => api.put(`/documents/insurances/${id}`, payload).then((r) => r.data),
  createVaccination: (payload) => api.post('/documents/vaccinations', payload).then((r) => r.data),
  updateVaccination: (id, payload) => api.put(`/documents/vaccinations/${id}`, payload).then((r) => r.data),
  remove: (type, id) => api.delete(`/documents/${type}/${id}`).then((r) => r.data),
  uploadFile: (formData) =>
    api.post('/documents/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  downloadFile: (id) => api.get(`/documents/files/${id}/download`, { responseType: 'blob' }),
  deleteFile: (id) => api.delete(`/documents/files/${id}`).then((r) => r.data),
};

export const tripApi = {
  list: (params) => api.get('/trips', { params }).then((r) => r.data),
  create: (payload) => api.post('/trips', payload).then((r) => r.data),
  remove: (id) => api.delete(`/trips/${id}`).then((r) => r.data),
};

export const reminderApi = {
  get: () => api.get('/reminders').then((r) => r.data),
  updatePrefs: (payload) => api.put('/reminders/preferences', payload).then((r) => r.data),
  sendTestEmail: (email) => api.post('/reminders/test-email', { email }).then((r) => r.data),
  notifications: () => api.get('/reminders/notifications').then((r) => r.data),
  markRead: () => api.patch('/reminders/notifications/read').then((r) => r.data),
};

export const destinationApi = {
  list: (params) => api.get('/destinations', { params }).then((r) => r.data),
  getOne: (code) => api.get(`/destinations/${code}`).then((r) => r.data),
  downloadPdf: (code) => api.get(`/destinations/${code}/checklist.pdf`, { responseType: 'blob' }),
};

export const ticketApi = {
  mine: () => api.get('/tickets/mine').then((r) => r.data),
  create: (payload) => api.post('/tickets', payload).then((r) => r.data),
};

export const adminApi = {
  analytics: () => api.get('/admin/analytics').then((r) => r.data),
  users: () => api.get('/admin/users').then((r) => r.data),
  toggleUser: (id, status) => api.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  tickets: () => api.get('/admin/tickets').then((r) => r.data),
  updateTicket: (id, payload) => api.patch(`/admin/tickets/${id}`, payload).then((r) => r.data),
  logs: () => api.get('/admin/logs').then((r) => r.data),
};
