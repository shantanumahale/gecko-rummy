require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const predictionRoutes = require('./routes/predictions');
const coinRoutes = require('./routes/coins');
const authService = require('./services/authService');
const predictionService = require('./services/predictionService');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api/coins', coinRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Authenticate socket connection
  socket.on('authenticate', (token) => {
    const decoded = authService.verifyToken(token);
    if (decoded) {
      socket.userId = decoded.id;
      socket.username = decoded.username;
      socket.emit('authenticated', { userId: decoded.id, username: decoded.username });
      console.log(`User ${decoded.username} authenticated`);
    } else {
      socket.emit('authentication_error', { message: 'Invalid token' });
    }
  });

  // Join prediction room
  socket.on('join_prediction', (predictionId) => {
    socket.join(`prediction_${predictionId}`);
    console.log(`${socket.username || socket.id} joined prediction ${predictionId}`);
  });

  // Leave prediction room
  socket.on('leave_prediction', (predictionId) => {
    socket.leave(`prediction_${predictionId}`);
    console.log(`${socket.username || socket.id} left prediction ${predictionId}`);
  });

  // Handle new bet placed
  socket.on('bet_placed', (data) => {
    const { predictionId, optionId, amount } = data;
    
    // Broadcast to all users in the prediction room
    io.to(`prediction_${predictionId}`).emit('bet_update', {
      predictionId,
      optionId,
      amount,
      username: socket.username,
      timestamp: new Date()
    });

    // Send updated prediction data
    const prediction = predictionService.getPrediction(predictionId);
    if (prediction) {
      io.to(`prediction_${predictionId}`).emit('prediction_update', prediction);
    }
  });

  // Handle prediction resolved
  socket.on('prediction_resolved', (data) => {
    const { predictionId, winningOptionId } = data;
    
    // Broadcast to all users
    io.emit('prediction_resolved', {
      predictionId,
      winningOptionId,
      timestamp: new Date()
    });

    const prediction = predictionService.getPrediction(predictionId);
    if (prediction) {
      io.emit('prediction_update', prediction);
    }
  });

  // Handle new prediction created
  socket.on('prediction_created', (prediction) => {
    io.emit('new_prediction', prediction);
  });

  // Handle user coin update
  socket.on('coins_updated', (data) => {
    if (socket.userId) {
      socket.emit('coin_balance_update', data);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Periodic tasks
setInterval(() => {
  predictionService.checkAndClosePredictions();
}, 60000); // Check every minute

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server, io };
