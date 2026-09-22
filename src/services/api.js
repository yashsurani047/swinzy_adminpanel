export const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:8000/api'
  : 'https://api.tiffinzy.shop/api';

export const apiFetch = async (endpoint, options = {}) => {
  const token = localStorage.getItem('admin_token');
  const headers = {
    ...options.headers,
  };

  // If sending FormData (file uploads), do NOT set Content-Type header.
  // The browser will automatically set 'multipart/form-data; boundary=...'
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  
  return fetch(url, {
    ...options,
    headers,
  });
};
