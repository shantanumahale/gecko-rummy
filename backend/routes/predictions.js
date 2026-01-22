const express = require('express');
const router = express.Router();
const predictionService = require('../services/predictionService');
const authMiddleware = require('../middleware/auth');

// Get all predictions
router.get('/', (req, res) => {
  try {
    const { status, category } = req.query;
    const predictions = predictionService.getAllPredictions({ status, category });
    res.json({ predictions });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single prediction
router.get('/:id', (req, res) => {
  try {
    const prediction = predictionService.getPrediction(req.params.id);
    
    if (!prediction) {
      return res.status(404).json({ message: 'Prediction not found' });
    }

    res.json({ prediction });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create prediction
router.post('/', authMiddleware, (req, res) => {
  try {
    const { title, description, options, endTime, category } = req.body;

    if (!title || !options || !endTime) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const result = predictionService.createPrediction(
      title,
      description,
      options,
      req.user.id,
      endTime,
      category
    );

    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Place bet
router.post('/:id/bet', authMiddleware, (req, res) => {
  try {
    const { optionId, amount } = req.body;

    if (!optionId || !amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid bet data' });
    }

    const result = predictionService.placeBet(
      req.params.id,
      req.user.id,
      optionId,
      amount
    );

    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Resolve prediction
router.post('/:id/resolve', authMiddleware, (req, res) => {
  try {
    const { winningOptionId } = req.body;

    if (!winningOptionId) {
      return res.status(400).json({ message: 'Winning option is required' });
    }

    const result = predictionService.resolvePrediction(
      req.params.id,
      winningOptionId,
      req.user.id
    );

    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's bets
router.get('/user/bets', authMiddleware, (req, res) => {
  try {
    const bets = predictionService.getUserBets(req.user.id);
    res.json({ bets });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get categories
router.get('/meta/categories', (req, res) => {
  try {
    const categories = predictionService.getCategories();
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
