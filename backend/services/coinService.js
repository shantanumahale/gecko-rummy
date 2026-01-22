const authService = require('./authService');

class CoinService {
  constructor() {
    // Start periodic check for coin claims
    this.startPeriodicCheck();
  }

  claimCoins(userId) {
    const user = authService.getUserById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    const result = user.claimCoins();
    
    if (result.success) {
      return {
        success: true,
        amount: result.amount,
        newBalance: result.newBalance,
        nextClaimTime: user.getTimeUntilNextClaim()
      };
    }

    return {
      success: false,
      message: result.message,
      nextClaimTime: user.getTimeUntilNextClaim()
    };
  }

  getClaimStatus(userId) {
    const user = authService.getUserById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    return {
      success: true,
      canClaim: user.canClaimCoins(),
      nextClaimTime: user.getTimeUntilNextClaim(),
      currentBalance: user.coins
    };
  }

  // Generate random bonus coins (lottery-style)
  generateRandomBonus(userId) {
    const user = authService.getUserById(userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    // Random bonus between 10 and 100 coins
    const bonus = Math.floor(Math.random() * 91) + 10;
    authService.updateUserCoins(userId, bonus);

    return {
      success: true,
      bonus,
      newBalance: user.coins + bonus
    };
  }

  startPeriodicCheck() {
    // Check every minute for users who can claim coins
    setInterval(() => {
      const users = authService.getAllUsers();
      users.forEach(user => {
        const fullUser = authService.getUserById(user.id);
        if (fullUser && fullUser.canClaimCoins()) {
          // Could send notification here
          console.log(`User ${user.username} can claim coins`);
        }
      });
    }, 60000); // Check every minute
  }
}

module.exports = new CoinService();
