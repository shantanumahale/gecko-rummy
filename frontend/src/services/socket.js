import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect(token) {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    this.socket.on('connect', () => {
      console.log('Socket connected');
      if (token) {
        this.socket.emit('authenticate', token);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('authenticated', (data) => {
      console.log('Socket authenticated:', data);
    });

    this.socket.on('authentication_error', (error) => {
      console.error('Socket authentication error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinPrediction(predictionId) {
    if (this.socket) {
      this.socket.emit('join_prediction', predictionId);
    }
  }

  leavePrediction(predictionId) {
    if (this.socket) {
      this.socket.emit('leave_prediction', predictionId);
    }
  }

  emitBetPlaced(predictionId, optionId, amount) {
    if (this.socket) {
      this.socket.emit('bet_placed', { predictionId, optionId, amount });
    }
  }

  emitPredictionResolved(predictionId, winningOptionId) {
    if (this.socket) {
      this.socket.emit('prediction_resolved', { predictionId, winningOptionId });
    }
  }

  emitPredictionCreated(prediction) {
    if (this.socket) {
      this.socket.emit('prediction_created', prediction);
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
      
      // Store listener for cleanup
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event).push(callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
      
      // Remove from stored listeners
      if (this.listeners.has(event)) {
        const callbacks = this.listeners.get(event);
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    }
  }

  removeAllListeners(event) {
    if (this.socket) {
      this.socket.removeAllListeners(event);
      this.listeners.delete(event);
    }
  }
}

export default new SocketService();
