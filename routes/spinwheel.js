const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const spinWheelService = require('../services/spinWheelService');
const { getSettings } = require('../services/settingsService');

// Get spin wheel configuration
router.get('/config', authMiddleware, async (req, res) => {
  try {
    const settings = await getSettings();
    res.json({
      success: true,
      config: settings.spinWheel
    });
  } catch (error) {
    console.error('Error fetching spin wheel config:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch spin wheel configuration' 
    });
  }
});

// Get user's daily spin count and limits
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const settings = await getSettings();
    const dailyLimit = settings.spinWheel.dailySpinLimit;
    
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todaySpins = await require('../models/SpinResult').countDocuments({
      userId,
      createdAt: { $gte: today, $lt: tomorrow }
    });
    
    res.json({
      success: true,
      dailySpins: todaySpins,
      dailyLimit,
      spinsRemaining: Math.max(0, dailyLimit - todaySpins),
      chipBalance: req.user.chipBalance,
      resetTime: tomorrow
    });
  } catch (error) {
    console.error('Error fetching spin status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch spin status' 
    });
  }
});

// Spin the wheel (REST endpoint - consider using socket for real-time)
router.post('/spin', authMiddleware, async (req, res) => {
  try {
    const { betAmount, selectedSegments, clientSeed } = req.body;
    const userId = req.user._id;
    const wallet = req.user.wallet;
    
    if (!betAmount || !selectedSegments || selectedSegments.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    const spinResult = await spinWheelService.spinWheel(
      userId, 
      wallet, 
      betAmount, 
      selectedSegments, 
      clientSeed || ''
    );
    
    res.json({
      success: true,
      result: spinResult
    });
    
  } catch (error) {
    console.error('Error spinning wheel:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get spin history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = parseInt(req.query.limit) || 10;
    
    const history = await spinWheelService.getRecentSpins(userId, limit);
    
    res.json({
      success: true,
      history
    });
  } catch (error) {
    console.error('Error fetching spin history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch spin history' 
    });
  }
});

// Verify spin result (provably fair verification)
router.post('/verify/:spinId', authMiddleware, async (req, res) => {
  try {
    const { spinId } = req.params;
    const spin = await require('../models/SpinResult').findById(spinId);
    
    if (!spin || spin.userId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        message: 'Spin result not found'
      });
    }
    
    // Return verification data for client-side verification
    res.json({
      success: true,
      verification: {
        serverSeed: spin.serverSeed,
        clientSeed: spin.clientSeed,
        nonce: spin.nonce,
        result: spin.segmentIndex,
        isValid: true // Client can verify this
      }
    });
    
  } catch (error) {
    console.error('Error verifying spin:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify spin result' 
    });
  }
});

module.exports = router;
