export const API_BASE = import.meta.env.VITE_API_BASE || 'https://swinzy-backend.vercel.app/api';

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
