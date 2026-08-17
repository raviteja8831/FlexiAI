import api from '../utils/api';

// Auth
export const authAPI = {
  sendOTP: (phone) => api.post('/auth/send-otp', { phone }),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  setupProfile: (data) => api.post('/auth/setup', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  login: (data) => api.post('/auth/login', data), // legacy password login (admin/web)
};

// Flexie types (master data)
export const flexieTypesAPI = {
  getAll: () => api.get('/flexie-types'),
  getOne: (id) => api.get(`/flexie-types/${id}`),
  create: (data) => api.post('/flexie-types', data),
  update: (id, data) => api.put(`/flexie-types/${id}`, data),
  remove: (id) => api.delete(`/flexie-types/${id}`),
};

// Locations
export const locationsAPI = {
  getCountries: () => api.get('/locations/countries'),
  getStates: (countryId) => api.get('/locations/states', { params: { country_id: countryId } }),
  getCities: (stateId) => api.get('/locations/cities', { params: { state_id: stateId } }),
  getAreas: (cityId) => api.get('/locations/areas', { params: { city_id: cityId } }),
  createCity: (stateId, name) => api.post('/locations/cities', { state_id: stateId, name }),
  createArea: (cityId, name) => api.post('/locations/areas', { city_id: cityId, name }),
  verifyCity: (id) => api.put(`/locations/cities/${id}/verify`),
  verifyArea: (id) => api.put(`/locations/areas/${id}/verify`),
};

// Notification templates (admin master data)
export const notificationTemplatesAPI = {
  getAll: () => api.get('/notification-templates'),
  update: (id, data) => api.put(`/notification-templates/${id}`, data),
};

// Notifications (per-user inbox)
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

// Places (owner listings)
export const placesAPI = {
  getMine: () => api.get('/places/mine'),
  search: (params) => api.get('/places/search', { params }),
  getOne: (id) => api.get(`/places/${id}`),
  create: (data) => api.post('/places', data),
  update: (id, data) => api.put(`/places/${id}`, data),
  submit: (id) => api.put(`/places/${id}/submit`),
  remove: (id) => api.delete(`/places/${id}`),
  // Admin
  adminGetAll: (status) => api.get('/places/admin', { params: status ? { status } : {} }),
  adminGetPending: () => api.get('/places/admin/pending'),
  adminApprove: (id) => api.put(`/places/${id}/approve`),
  adminReject: (id, reason) => api.put(`/places/${id}/reject`, { reason }),
};

// Bookings
export const bookingsAPI = {
  create: (data) => api.post('/bookings', data),
  getMine: () => api.get('/bookings/mine'),
  getOne: (id) => api.get(`/bookings/${id}`),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason }),
  getPlaceCalendar: (placeId) => api.get(`/bookings/place/${placeId}/calendar`),
  // Owner
  getRequests: (status) => api.get('/bookings/requests', { params: status ? { status } : {} }),
  approve: (id) => api.put(`/bookings/${id}/approve`),
  reject: (id, reason) => api.put(`/bookings/${id}/reject`, { reason }),
};

// Payments (PhonePe checkout)
export const paymentsAPI = {
  initiate: (bookingId) => api.post('/payments/initiate', { booking_id: bookingId }),
  getStatus: (bookingId) => api.get(`/payments/${bookingId}/status`),
};

// Billing (invoices)
export const billingAPI = {
  getMine: () => api.get('/billing/mine'),
  getOne: (id) => api.get(`/billing/${id}`),
};

// Payouts (owner earnings)
export const payoutsAPI = {
  getMine: () => api.get('/payouts/mine'),
  adminGetAll: (status) => api.get('/payouts/admin', { params: status ? { status } : {} }),
  markPaid: (id, payoutReference) => api.put(`/payouts/${id}/mark-paid`, { payout_reference: payoutReference }),
};

// Admin reports
export const reportsAPI = {
  getOverview: () => api.get('/reports/overview'),
};

// Place images
export const placeImagesAPI = {
  getAll: (placeId) => api.get(`/place-images/place/${placeId}`),
  upload: (placeId, formData) => api.post(`/place-images/place/${placeId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  setPrimary: (imageId) => api.put(`/place-images/${imageId}/primary`),
  remove: (imageId) => api.delete(`/place-images/${imageId}`),
};

// Admin
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getSettings: () => api.get('/admin/settings'),
  updateSetting: (key_name, value) => api.put('/admin/settings', { key_name, value }),
  getUsers: (role) => api.get('/admin/users', { params: role ? { role } : {} }),
  setUserActive: (id, is_active) => api.put(`/admin/users/${id}/active`, { is_active }),
  setUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  createDesigner: (data) => api.post('/admin/designers', data),
};

// Design production workflow
export const designRequestsAPI = {
  getEligibleBookings: () => api.get('/design-requests/eligible-bookings'),
  create: (data) => api.post('/design-requests', data),
  adminGetAll: (status) => api.get('/design-requests/admin', { params: status ? { status } : {} }),
  getMine: () => api.get('/design-requests/mine'),
  getForCustomer: () => api.get('/design-requests/customer-mine'),
  getOne: (id) => api.get(`/design-requests/${id}`),
  uploadAsset: (id, formData) => api.post(`/design-requests/${id}/assets`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  selectSample: (id, assetId) => api.put(`/design-requests/${id}/select-sample`, { asset_id: assetId }),
  customerApprove: (id) => api.put(`/design-requests/${id}/customer-approve`),
  customerReject: (id, feedback) => api.put(`/design-requests/${id}/customer-reject`, { feedback }),
  deploy: (id) => api.put(`/design-requests/${id}/deploy`),
};
