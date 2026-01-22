import { create } from 'zustand';
import { authAPI, predictionsAPI, coinsAPI } from '../services/api';
import socketService from '../services/socket';

const useStore = create((set, get) => ({
  // Auth state
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,

  // Predictions state
  predictions: [],
  currentPrediction: null,
  userBets: [],
  categories: [],

  // UI state
  loading: false,
  error: null,

  // Auth actions
  login: async (username, password) => {
    set({ loading: true, error: null });
    try {
      const response = await authAPI.login(username, password);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      set({ token, user, isAuthenticated: true, loading: false });
      
      // Connect socket
      socketService.connect(token);
      
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  register: async (username, password, email) => {
    set({ loading: true, error: null });
    try {
      const response = await authAPI.register(username, password, email);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      set({ token, user, isAuthenticated: true, loading: false });
      
      // Connect socket
      socketService.connect(token);
      
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    socketService.disconnect();
    set({ 
      user: null, 
      token: null, 
      isAuthenticated: false,
      predictions: [],
      currentPrediction: null,
      userBets: []
    });
  },

  fetchUser: async () => {
    try {
      const response = await authAPI.getMe();
      set({ user: response.data.user, isAuthenticated: true });
      
      // Connect socket if not connected
      const token = get().token;
      if (token) {
        socketService.connect(token);
      }
    } catch (error) {
      get().logout();
    }
  },

  updateUserCoins: (coins) => {
    set((state) => ({
      user: state.user ? { ...state.user, coins } : null
    }));
  },

  // Predictions actions
  fetchPredictions: async (filter = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await predictionsAPI.getAll(filter);
      set({ predictions: response.data.predictions, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch predictions', loading: false });
    }
  },

  fetchPrediction: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await predictionsAPI.getById(id);
      set({ currentPrediction: response.data.prediction, loading: false });
      
      // Join prediction room
      socketService.joinPrediction(id);
    } catch (error) {
      set({ error: 'Failed to fetch prediction', loading: false });
    }
  },

  createPrediction: async (data) => {
    set({ loading: true, error: null });
    try {
      const response = await predictionsAPI.create(data);
      const prediction = response.data.prediction;
      
      set((state) => ({
        predictions: [prediction, ...state.predictions],
        loading: false
      }));
      
      // Emit to socket
      socketService.emitPredictionCreated(prediction);
      
      return { success: true, prediction };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create prediction';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  placeBet: async (predictionId, optionId, amount) => {
    set({ loading: true, error: null });
    try {
      const response = await predictionsAPI.placeBet(predictionId, optionId, amount);
      const { prediction, userCoins } = response.data;
      
      // Update user coins
      get().updateUserCoins(userCoins);
      
      // Update prediction
      set((state) => ({
        currentPrediction: prediction,
        predictions: state.predictions.map(p => 
          p.id === predictionId ? prediction : p
        ),
        loading: false
      }));
      
      // Emit to socket
      socketService.emitBetPlaced(predictionId, optionId, amount);
      
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to place bet';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  resolvePrediction: async (predictionId, winningOptionId) => {
    set({ loading: true, error: null });
    try {
      const response = await predictionsAPI.resolve(predictionId, winningOptionId);
      const { prediction, payouts } = response.data;
      
      // Update prediction
      set((state) => ({
        currentPrediction: prediction,
        predictions: state.predictions.map(p => 
          p.id === predictionId ? prediction : p
        ),
        loading: false
      }));
      
      // Emit to socket
      socketService.emitPredictionResolved(predictionId, winningOptionId);
      
      // Refresh user data to get updated coins
      await get().fetchUser();
      
      return { success: true, payouts };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to resolve prediction';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  fetchUserBets: async () => {
    try {
      const response = await predictionsAPI.getUserBets();
      set({ userBets: response.data.bets });
    } catch (error) {
      console.error('Failed to fetch user bets:', error);
    }
  },

  updatePredictionFromSocket: (prediction) => {
    set((state) => ({
      predictions: state.predictions.map(p => 
        p.id === prediction.id ? prediction : p
      ),
      currentPrediction: state.currentPrediction?.id === prediction.id 
        ? prediction 
        : state.currentPrediction
    }));
  },

  addNewPrediction: (prediction) => {
    set((state) => ({
      predictions: [prediction, ...state.predictions]
    }));
  },

  // Coins actions
  claimCoins: async () => {
    set({ loading: true, error: null });
    try {
      const response = await coinsAPI.claim();
      const { newBalance } = response.data;
      
      get().updateUserCoins(newBalance);
      set({ loading: false });
      
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to claim coins';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  getRandomBonus: async () => {
    set({ loading: true, error: null });
    try {
      const response = await coinsAPI.getRandomBonus();
      const { newBalance, bonus } = response.data;
      
      get().updateUserCoins(newBalance);
      set({ loading: false });
      
      return { success: true, bonus };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to get bonus';
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  clearError: () => set({ error: null })
}));

export default useStore;
