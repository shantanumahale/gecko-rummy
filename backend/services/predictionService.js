const Prediction = require('../models/Prediction');
const authService = require('./authService');

class PredictionService {
  constructor() {
    this.predictions = new Map(); // In-memory storage (use database in production)
  }

  createPrediction(title, description, options, creatorId, endTime, category) {
    if (!title || !options || options.length < 2) {
      return { success: false, message: 'Invalid prediction data' };
    }

    const prediction = new Prediction(title, description, options, creatorId, endTime, category);
    this.predictions.set(prediction.id, prediction);

    return { success: true, prediction: prediction.toJSON() };
  }

  getPrediction(predictionId) {
    const prediction = this.predictions.get(predictionId);
    return prediction ? prediction.toJSON() : null;
  }

  getAllPredictions(filter = {}) {
    let predictions = Array.from(this.predictions.values());

    // Filter by status
    if (filter.status) {
      predictions = predictions.filter(p => p.status === filter.status);
    }

    // Filter by category
    if (filter.category) {
      predictions = predictions.filter(p => p.category === filter.category);
    }

    // Sort by creation date (newest first)
    predictions.sort((a, b) => b.createdAt - a.createdAt);

    return predictions.map(p => p.toJSON());
  }

  placeBet(predictionId, userId, optionId, amount) {
    const prediction = this.predictions.get(predictionId);
    if (!prediction) {
      return { success: false, message: 'Prediction not found' };
    }

    const user = authService.getUserById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    if (user.coins < amount) {
      return { success: false, message: 'Insufficient coins' };
    }

    const result = prediction.placeBet(userId, user.username, optionId, amount);
    
    if (result.success) {
      // Deduct coins from user
      authService.updateUserCoins(userId, -amount);
      authService.updateUserStats(userId, false, amount); // Mark as loss initially
      
      return {
        success: true,
        prediction: prediction.toJSON(),
        userCoins: user.coins - amount
      };
    }

    return result;
  }

  resolvePrediction(predictionId, winningOptionId, resolverId) {
    const prediction = this.predictions.get(predictionId);
    if (!prediction) {
      return { success: false, message: 'Prediction not found' };
    }

    // Only creator can resolve (in production, add admin role)
    if (prediction.creatorId !== resolverId) {
      return { success: false, message: 'Only creator can resolve this prediction' };
    }

    const result = prediction.resolve(winningOptionId);
    
    if (result.success) {
      // Distribute payouts to winners
      result.payouts.forEach(payout => {
        authService.updateUserCoins(payout.userId, payout.payout);
        // Update stats: remove initial loss, add actual result
        const user = authService.getUserById(payout.userId);
        if (user) {
          user.totalLosses -= payout.betAmount; // Remove initial loss
          user.totalWinnings += payout.profit; // Add profit
        }
      });

      return {
        success: true,
        prediction: prediction.toJSON(),
        payouts: result.payouts
      };
    }

    return result;
  }

  getUserBets(userId) {
    const userBets = [];
    
    this.predictions.forEach(prediction => {
      prediction.options.forEach(option => {
        const userBet = option.bettors.find(b => b.userId === userId);
        if (userBet) {
          userBets.push({
            predictionId: prediction.id,
            predictionTitle: prediction.title,
            optionId: option.id,
            optionText: option.text,
            amount: userBet.amount,
            placedAt: userBet.placedAt,
            status: prediction.status,
            isWinner: prediction.winningOptionId === option.id,
            prediction: prediction.toJSON()
          });
        }
      });
    });

    return userBets.sort((a, b) => b.placedAt - a.placedAt);
  }

  getCategories() {
    const categories = new Set();
    this.predictions.forEach(p => categories.add(p.category));
    return Array.from(categories);
  }

  // Auto-close predictions that have passed their end time
  checkAndClosePredictions() {
    const now = new Date();
    this.predictions.forEach(prediction => {
      if (prediction.status === 'active' && now > prediction.endTime) {
        prediction.status = 'closed';
      }
    });
  }
}

module.exports = new PredictionService();
