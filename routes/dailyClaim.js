const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const dailyClaimService = require('../services/dailyClaimService');

// Claim daily reward
router.post('/claim', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const wallet = req.user.wallet;

    const claimResult = await dailyClaimService.processDailyClaim(userId, wallet);

    res.json({
      success: true,
      claimResult
    });

  } catch (error) {
    console.error('Error processing daily claim:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get claim status
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;

    const status = await dailyClaimService.getClaimStatus(userId);

    res.json({
      success: true,
      status
    });

  } catch (error) {
    console.error('Error getting claim status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch claim status' 
    });
  }
});

// Get claim history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = parseInt(req.query.limit) || 10;

    const history = await dailyClaimService.getClaimHistory(userId, limit);

    res.json({
      success: true,
      history
    });

  } catch (error) {
    console.error('Error fetching claim history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch claim history' 
    });
  }
});

module.exports = router;
