import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (username, password, email) =>
    api.post('/auth/register', { username, password, email }),
  
  login: (username, password) =>
    api.post('/auth/login', { username, password }),
  
  getMe: () =>
    api.get('/auth/me'),
  
  getLeaderboard: () =>
    api.get('/auth/leaderboard')
};

// Predictions API
export const predictionsAPI = {
  getAll: (params) =>
    api.get('/predictions', { params }),
  
  getById: (id) =>
    api.get(`/predictions/${id}`),
  
  create: (data) =>
    api.post('/predictions', data),
  
  placeBet: (id, optionId, amount) =>
    api.post(`/predictions/${id}/bet`, { optionId, amount }),
  
  resolve: (id, winningOptionId) =>
    api.post(`/predictions/${id}/resolve`, { winningOptionId }),
  
  getUserBets: () =>
    api.get('/predictions/user/bets'),
  
  getCategories: () =>
    api.get('/predictions/meta/categories')
};

// Coins API
export const coinsAPI = {
  claim: () =>
    api.post('/coins/claim'),
  
  getClaimStatus: () =>
    api.get('/coins/claim-status'),
  
  getRandomBonus: () =>
    api.post('/coins/random-bonus')
};

export default api;
