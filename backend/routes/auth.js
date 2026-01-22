const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const authMiddleware = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, password, email } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const result = await authService.register(username, password, email);

    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const result = await authService.login(username, password);

    if (!result.success) {
      return res.status(401).json({ message: result.message });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current user
router.get('/me', authMiddleware, (req, res) => {
  try {
    const user = authService.getUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', (req, res) => {
  try {
    const users = authService.getAllUsers();
    
    // Sort by total winnings
    const leaderboard = users
      .sort((a, b) => b.totalWinnings - a.totalWinnings)
      .slice(0, 10)
      .map((user, index) => ({
        rank: index + 1,
        username: user.username,
        totalWinnings: user.totalWinnings,
        betsPlaced: user.betsPlaced,
        coins: user.coins
      }));

    res.json({ leaderboard });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
