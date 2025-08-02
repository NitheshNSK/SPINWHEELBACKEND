const DailyClaim = require('../models/DailyClaim');
const User = require('../models/User');
const { getSettings } = require('./settingsService');

class DailyClaimService {

  // Check if user can claim today
  async canClaimToday(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.lastDailyClaim) {
        return { canClaim: true, streak: 0, hoursUntilNext: 0 };
      }

      const now = new Date();
      const lastClaim = new Date(user.lastDailyClaim);
      const hoursSinceLastClaim = (now - lastClaim) / (1000 * 60 * 60);

      if (hoursSinceLastClaim >= 24) {
        // Check if streak should be reset (more than 48 hours)
        const streak = hoursSinceLastClaim <= 48 ? user.dailyClaimStreak : 0;
        return { canClaim: true, streak, hoursUntilNext: 0 };
      }

      const hoursUntilNext = 24 - hoursSinceLastClaim;
      return { canClaim: false, streak: user.dailyClaimStreak, hoursUntilNext };

    } catch (error) {
      console.error('Error checking claim eligibility:', error);
      throw error;
    }
  }

  // Process daily claim
  async processDailyClaim(userId, wallet) {
    try {
      const user = await User.findById(userId);
      const settings = await getSettings();

      if (!user) {
        throw new Error('User not found');
      }

      const claimCheck = await this.canClaimToday(userId);
      if (!claimCheck.canClaim) {
        throw new Error(`You can claim again in ${claimCheck.hoursUntilNext.toFixed(1)} hours`);
      }

      // Calculate new streak
      const now = new Date();
      const lastClaim = user.lastDailyClaim ? new Date(user.lastDailyClaim) : null;
      const hoursSinceLastClaim = lastClaim ? (now - lastClaim) / (1000 * 60 * 60) : 999;

      let newStreak = 1;
      if (lastClaim && hoursSinceLastClaim <= 48) {
        newStreak = user.dailyClaimStreak + 1;
      }

      // Calculate reward with streak bonus
      const baseReward = settings.dailyClaim.baseReward;
      let streakMultiplier = 1;

      const streakBonuses = settings.dailyClaim.streakBonuses;
      for (const [day, multiplier] of Object.entries(streakBonuses)) {
        if (newStreak >= parseInt(day)) {
          streakMultiplier = multiplier;
        }
      }

      const finalReward = Math.floor(baseReward * streakMultiplier);
      const isStreakBonus = streakMultiplier > 1;

      // Update user
      user.chipBalance += finalReward;
      user.lastDailyClaim = now;
      user.dailyClaimStreak = newStreak;
      await user.save();

      // Record claim
      const dailyClaim = new DailyClaim({
        userId,
        wallet,
        claimDate: now,
        streakDay: newStreak,
        rewardAmount: finalReward,
        rewardType: 'chips',
        isStreakBonus,
        bonusMultiplier: streakMultiplier
      });

      await dailyClaim.save();

      return {
        success: true,
        rewardAmount: finalReward,
        newStreak: newStreak,
        bonusMultiplier: streakMultiplier,
        newChipBalance: user.chipBalance,
        nextClaimIn: 24 // hours
      };

    } catch (error) {
      console.error('Error processing daily claim:', error);
      throw error;
    }
  }

  // Get user's claim history
  async getClaimHistory(userId, limit = 10) {
    try {
      const claims = await DailyClaim.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit);

      return claims;
    } catch (error) {
      console.error('Error fetching claim history:', error);
      throw error;
    }
  }

  // Get daily claim status
  async getClaimStatus(userId) {
    try {
      const user = await User.findById(userId);
      const settings = await getSettings();

      if (!user) {
        throw new Error('User not found');
      }

      const claimCheck = await this.canClaimToday(userId);
      const baseReward = settings.dailyClaim.baseReward;

      // Calculate potential reward
      let streakMultiplier = 1;
      const nextStreak = claimCheck.canClaim ? (claimCheck.streak + 1) : user.dailyClaimStreak;

      const streakBonuses = settings.dailyClaim.streakBonuses;
      for (const [day, multiplier] of Object.entries(streakBonuses)) {
        if (nextStreak >= parseInt(day)) {
          streakMultiplier = multiplier;
        }
      }

      const potentialReward = Math.floor(baseReward * streakMultiplier);

      return {
        canClaim: claimCheck.canClaim,
        currentStreak: user.dailyClaimStreak,
        potentialReward,
        streakMultiplier,
        hoursUntilNext: claimCheck.hoursUntilNext,
        lastClaimDate: user.lastDailyClaim
      };

    } catch (error) {
      console.error('Error getting claim status:', error);
      throw error;
    }
  }
}

module.exports = new DailyClaimService();
