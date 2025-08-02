const crypto = require('crypto');
const SpinWheel = require('../models/SpinWheel');
const SpinResult = require('../models/SpinResult');
const User = require('../models/User');
const { getSettings } = require('./settingsService');

class SpinWheelService {
  
  // Spin the wheel
  async spinWheel(userId, wallet, betAmount, selectedSegments, clientSeed = '') {
    try {
      const user = await User.findById(userId);
      const settings = await getSettings();
      const dailyLimit = settings.spinWheel.dailySpinLimit;
      
      // Validate user eligibility
      const today = new Date();
      const todaySpins = await SpinResult.countDocuments({
        userId,
        createdAt: { $gte: today.setUTCHours(0, 0, 0, 0) },
        createdAt: { $lt: today.setUTCHours(23, 59, 59, 999) }
      });
      
      if (todaySpins >= dailyLimit) {
        throw new Error('Daily spin limit reached.');
      }

      if (user.chipBalance < betAmount) {
        throw new Error('Insufficient chip balance.');
      }

      // Check if user selection matches segment indices
      const segmentsConfig = settings.spinWheel.segments;
      const segmentIndices = selectedSegments.map(color => {
        return segmentsConfig.findIndex(segment => segment.color === color);
      });

      if (segmentIndices.includes(-1)) {
        throw new Error('Invalid segment selection.');
      }

      // Start the wheel spin
      user.chipBalance -= betAmount;
      await user.save();

      // Generate a server-side seed
      const serverSeed = crypto.randomBytes(16).toString('hex');
      const nonce = todaySpins + 1;
      const winningSegmentData = this.calculateWinningSegment(serverSeed, clientSeed, nonce, segmentsConfig);
      const winningSegment = winningSegmentData.segment;
      const segmentIndex = winningSegmentData.index;

      // Decide if user wins
      const isWin = selectedSegments.includes(winningSegment.color);
      const winAmount = isWin ? betAmount * winningSegment.multiplier : 0;
      const netGain = winAmount - betAmount;

      // Update user's chip balance
      if (isWin) {
        user.chipBalance += winAmount;
      }

      await user.save();

      // Record spin result
      const spinResult = new SpinResult({
        userId,
        wallet,
        wheelId: null, // Assuming a single wheel configuration
        betAmount,
        selectedSegments,
        resultSegment: winningSegment.color,
        resultMultiplier: winningSegment.multiplier,
        segmentIndex: segmentIndex,
        isWin,
        winAmount,
        netGain,
        serverSeed,
        clientSeed,
        nonce,
        dailySpinCount: nonce
      });

      await spinResult.save();

      return spinResult;

    } catch (error) {
      console.error('Error spinning wheel:', error);
      throw error;
    }
  }

  // Calculate winning segment based on weighted probability
  calculateWinningSegment(serverSeed, clientSeed, nonce, segments) {
    const hash = crypto.createHash('sha256');
    hash.update(serverSeed + clientSeed + nonce.toString());
    const digest = hash.digest('hex');
    const randomNumber = parseInt(digest.slice(0, 8), 16);
    
    // Create weighted segments array
    const weightedSegments = [];
    segments.forEach((segment) => {
      for (let i = 0; i < segment.count; i++) {
        weightedSegments.push(segment);
      }
    });
    
    const segmentIndex = randomNumber % weightedSegments.length;
    return {
      segment: weightedSegments[segmentIndex],
      index: segmentIndex
    };
  }

  // Get recent spin results
  async getRecentSpins(userId, limit = 5) {
    try {
      const recentSpins = await SpinResult.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit);
      
      return recentSpins;
    } catch (error) {
      console.error('Error fetching recent spins:', error);
      throw error;
    }
  }
}

module.exports = new SpinWheelService();
