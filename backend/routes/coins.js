const express = require('express');
const router = express.Router();
const coinService = require('../services/coinService');
const authMiddleware = require('../middleware/auth');

// Claim coins
router.post('/claim', authMiddleware, (req, res) => {
  try {
    const result = coinService.claimCoins(req.user.id);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get claim status
router.get('/claim-status', authMiddleware, (req, res) => {
  try {
    const result = coinService.getClaimStatus(req.user.id);

    if (!result.success) {
      return res.status(404).json(result);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Generate random bonus (lottery)
router.post('/random-bonus', authMiddleware, (req, res) => {
  try {
    const result = coinService.generateRandomBonus(req.user.id);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
