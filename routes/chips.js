const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const chipPurchaseService = require('../services/chipPurchaseService');

// Get available chip packages
router.get('/packages', authMiddleware, async (req, res) => {
  try {
    const packages = await chipPurchaseService.getAvailablePackages();
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error('Error fetching chip packages:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch chip packages' 
    });
  }
});

// Create a purchase order
router.post('/purchase', authMiddleware, async (req, res) => {
  try {
    const { packageIndex } = req.body;
    const userId = req.user._id;
    const wallet = req.user.wallet;
    
    if (packageIndex === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Package index is required'
      });
    }
    
    const order = await chipPurchaseService.createPurchaseOrder(userId, wallet, packageIndex);
    
    res.json({
      success: true,
      order
    });
    
  } catch (error) {
    console.error('Error creating purchase order:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Complete a purchase with transaction hash
router.post('/complete/:purchaseId', authMiddleware, async (req, res) => {
  try {
    const { purchaseId } = req.params;
    const { transactionHash } = req.body;
    
    if (!transactionHash) {
      return res.status(400).json({
        success: false,
        message: 'Transaction hash is required'
      });
    }
    
    const result = await chipPurchaseService.completePurchase(purchaseId, transactionHash);
    
    res.json({
      success: true,
      result
    });
    
  } catch (error) {
    console.error('Error completing purchase:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get user's purchase history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = parseInt(req.query.limit) || 10;
    
    const history = await chipPurchaseService.getUserPurchaseHistory(userId, limit);
    
    res.json({
      success: true,
      history
    });
  } catch (error) {
    console.error('Error fetching purchase history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch purchase history' 
    });
  }
});

// Get user's current chip balance
router.get('/balance', authMiddleware, async (req, res) => {
  try {
    res.json({
      success: true,
      chipBalance: req.user.chipBalance
    });
  } catch (error) {
    console.error('Error fetching chip balance:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch chip balance' 
    });
  }
});

module.exports = router;
