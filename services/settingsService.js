const Settings = require('../models/Settings');

class SettingsService {
  async getSettings() {
    try {
      let settings = await Settings.findOne({});
      
      if (!settings) {
        // Create default settings if none exist
        settings = new Settings({
          spinWheel: {
            segments: [
              { color: 'green', multiplier: 14, count: 1, probability: 1/15 },
              { color: 'red', multiplier: 3, count: 7, probability: 7/15 },
              { color: 'blue', multiplier: 2, count: 7, probability: 7/15 }
            ],
            dailySpinLimit: parseInt(process.env.DEFAULT_DAILY_SPIN_LIMIT) || 50,
            minBet: parseInt(process.env.DEFAULT_MIN_BET) || 10,
            maxBet: parseInt(process.env.DEFAULT_MAX_BET) || 1000,
            isActive: true
          },
          dailyClaim: {
            baseAmount: parseInt(process.env.DAILY_CLAIM_BASE_AMOUNT) || 50,
            streakBonus: parseInt(process.env.DAILY_CLAIM_STREAK_BONUS) || 10,
            maxStreak: parseInt(process.env.MAX_DAILY_CLAIM_STREAK) || 7,
            isActive: true
          },
          referral: {
            bonusAmount: parseInt(process.env.REFERRAL_BONUS) || 100,
            referredUserBonus: parseInt(process.env.REFERRED_USER_BONUS) || 50,
            isActive: true
          }
        });
        await settings.save();
      }
      
      return settings;
    } catch (error) {
      console.error('Error fetching settings:', error);
      throw error;
    }
  }
  
  async updateSettings(updates) {
    try {
      const settings = await Settings.findOneAndUpdate(
        {},
        { $set: updates, updatedAt: new Date() },
        { new: true, upsert: true }
      );
      
      return settings;
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    }
  }
}

module.exports = new SettingsService();

let cachedSettings = null;

async function getSettings() {
  if (!cachedSettings) {
    cachedSettings = await Settings.findOne();
    if (!cachedSettings) {
      cachedSettings = await Settings.create({});
    }
  }
  return cachedSettings;
}

async function refreshSettings() {
  cachedSettings = await Settings.findOne();
  return cachedSettings;
}

module.exports = { getSettings, refreshSettings };
