const { v4: uuidv4 } = require('uuid');

class Prediction {
  constructor(title, description, options, creatorId, endTime, category) {
    this.id = uuidv4();
    this.title = title;
    this.description = description;
    this.options = options.map(opt => ({
      id: uuidv4(),
      text: opt,
      totalBets: 0,
      totalCoins: 0,
      bettors: []
    }));
    this.creatorId = creatorId;
    this.category = category || 'general';
    this.status = 'active'; // active, closed, resolved
    this.createdAt = new Date();
    this.endTime = new Date(endTime);
    this.resolvedAt = null;
    this.winningOptionId = null;
    this.totalBets = 0;
    this.totalCoins = 0;
  }

  placeBet(userId, username, optionId, amount) {
    if (this.status !== 'active') {
      return { success: false, message: 'Prediction is not active' };
    }

    if (new Date() > this.endTime) {
      this.status = 'closed';
      return { success: false, message: 'Betting period has ended' };
    }

    const option = this.options.find(opt => opt.id === optionId);
    if (!option) {
      return { success: false, message: 'Invalid option' };
    }

    // Check if user already bet on this prediction
    const existingBet = option.bettors.find(b => b.userId === userId);
    if (existingBet) {
      existingBet.amount += amount;
    } else {
      option.bettors.push({
        userId,
        username,
        amount,
        placedAt: new Date()
      });
    }

    option.totalBets++;
    option.totalCoins += amount;
    this.totalBets++;
    this.totalCoins += amount;

    return { success: true, prediction: this };
  }

  resolve(winningOptionId) {
    if (this.status === 'resolved') {
      return { success: false, message: 'Already resolved' };
    }

    const winningOption = this.options.find(opt => opt.id === winningOptionId);
    if (!winningOption) {
      return { success: false, message: 'Invalid winning option' };
    }

    this.status = 'resolved';
    this.winningOptionId = winningOptionId;
    this.resolvedAt = new Date();

    // Calculate payouts
    const payouts = [];
    const totalPool = this.totalCoins;
    const winningPool = winningOption.totalCoins;

    if (winningPool > 0) {
      winningOption.bettors.forEach(bettor => {
        const share = bettor.amount / winningPool;
        const payout = Math.floor(totalPool * share);
        payouts.push({
          userId: bettor.userId,
          username: bettor.username,
          betAmount: bettor.amount,
          payout: payout,
          profit: payout - bettor.amount
        });
      });
    }

    return { success: true, payouts, prediction: this };
  }

  getOdds() {
    return this.options.map(option => ({
      id: option.id,
      text: option.text,
      totalBets: option.totalBets,
      totalCoins: option.totalCoins,
      odds: this.totalCoins > 0 ? (this.totalCoins / Math.max(option.totalCoins, 1)).toFixed(2) : '0.00',
      percentage: this.totalCoins > 0 ? ((option.totalCoins / this.totalCoins) * 100).toFixed(1) : '0.0'
    }));
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      options: this.options,
      creatorId: this.creatorId,
      category: this.category,
      status: this.status,
      createdAt: this.createdAt,
      endTime: this.endTime,
      resolvedAt: this.resolvedAt,
      winningOptionId: this.winningOptionId,
      totalBets: this.totalBets,
      totalCoins: this.totalCoins,
      odds: this.getOdds()
    };
  }
}

module.exports = Prediction;
