const jwt = require('jsonwebtoken');
const User = require('../models/User');

class AuthService {
  constructor() {
    this.users = new Map(); // In-memory storage (use database in production)
  }

  async register(username, password, email) {
    // Check if user already exists
    const existingUser = Array.from(this.users.values()).find(
      u => u.username === username || u.email === email
    );

    if (existingUser) {
      return { success: false, message: 'Username or email already exists' };
    }

    const user = new User(username, password, email);
    await user.hashPassword();
    this.users.set(user.id, user);

    const token = this.generateToken(user);

    return {
      success: true,
      token,
      user: user.toJSON()
    };
  }

  async login(username, password) {
    const user = Array.from(this.users.values()).find(
      u => u.username === username
    );

    if (!user) {
      return { success: false, message: 'Invalid credentials' };
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return { success: false, message: 'Invalid credentials' };
    }

    const token = this.generateToken(user);

    return {
      success: true,
      token,
      user: user.toJSON()
    };
  }

  generateToken(user) {
    return jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  getUserById(userId) {
    return this.users.get(userId);
  }

  getAllUsers() {
    return Array.from(this.users.values()).map(u => u.toJSON());
  }

  updateUserCoins(userId, amount) {
    const user = this.users.get(userId);
    if (user) {
      user.coins += amount;
      return user.toJSON();
    }
    return null;
  }

  updateUserStats(userId, won, amount) {
    const user = this.users.get(userId);
    if (user) {
      user.betsPlaced++;
      if (won) {
        user.totalWinnings += amount;
      } else {
        user.totalLosses += amount;
      }
      return user.toJSON();
    }
    return null;
  }
}

module.exports = new AuthService();
