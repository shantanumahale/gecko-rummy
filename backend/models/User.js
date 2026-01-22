const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class User {
  constructor(username, password, email) {
    this.id = uuidv4();
    this.username = username;
    this.password = password;
    this.email = email;
    this.coins = parseInt(process.env.INITIAL_COINS) || 1000;
    this.lastCoinClaim = null;
    this.createdAt = new Date();
    this.totalWinnings = 0;
    this.totalLosses = 0;
    this.betsPlaced = 0;
  }

  async hashPassword() {
    this.password = await bcrypt.hash(this.password, 10);
  }

  async comparePassword(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
  }

  canClaimCoins() {
    if (!this.lastCoinClaim) return true;
    
    const hoursInterval = parseInt(process.env.COIN_REPLENISH_INTERVAL_HOURS) || 6;
    const timeDiff = Date.now() - new Date(this.lastCoinClaim).getTime();
    const hoursDiff = timeDiff / (1000 * 60 * 60);
    
    return hoursDiff >= hoursInterval;
  }

  claimCoins() {
    if (!this.canClaimCoins()) {
      return { success: false, message: 'Cannot claim coins yet' };
    }
    
    const amount = parseInt(process.env.COIN_REPLENISH_AMOUNT) || 500;
    this.coins += amount;
    this.lastCoinClaim = new Date();
    
    return { success: true, amount, newBalance: this.coins };
  }

  getTimeUntilNextClaim() {
    if (!this.lastCoinClaim) return 0;
    
    const hoursInterval = parseInt(process.env.COIN_REPLENISH_INTERVAL_HOURS) || 6;
    const timeDiff = Date.now() - new Date(this.lastCoinClaim).getTime();
    const hoursDiff = timeDiff / (1000 * 60 * 60);
    const remainingHours = Math.max(0, hoursInterval - hoursDiff);
    
    return remainingHours * 60 * 60 * 1000; // Return in milliseconds
  }

  toJSON() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      coins: this.coins,
      lastCoinClaim: this.lastCoinClaim,
      totalWinnings: this.totalWinnings,
      totalLosses: this.totalLosses,
      betsPlaced: this.betsPlaced,
      createdAt: this.createdAt
    };
  }
}

module.exports = User;
