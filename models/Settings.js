const mongoose = require("mongoose");

const SettingsSchema = new mongoose.Schema({
  min: { type: Number, default: 10 },
  max: { type: Number, default: 1000 },
  feePercent: { type: Number, default: 3 },
  charity: { type: Number, default: 1 },
  lp: { type: Number, default: 1 },
  platform: { type: Number, default: 1 },
  rewardAmount: { type: Number, default: 1 },
  minTaps: { type: Number, default: 100 },
  signupBonus: { type: Number, default: 1 },
  maxPerDay: { type: Number, default: 10 },
  dailyLimit: { type: Number, default: 2000 },
  baseReward: { type: Number, default: 0.001 },
  cooldownMs: { type: Number, default: 50 },

  dailyRewards: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      enabled: true,
      rewards: [100, 100, 200, 200, 300, 400, 500],
    },
  },

  earningMilestones: {
    type: mongoose.Schema.Types.Mixed,
    default: [
      { taps: 100, reward: 1 },
      { taps: 1000, reward: 10 },
      { taps: 10000, reward: 100 },
    ],
  },

  // Spin Wheel Configuration
  spinWheel: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      enabled: true,
      dailySpinLimit: 10,
      minBet: 10,
      maxBet: 1000,
      segments: [
        { color: 'green', multiplier: 14, count: 1 },
        { color: 'red', multiplier: 3, count: 7 },
        { color: 'blue', multiplier: 2, count: 7 }
      ]
    }
  },

  // Chip Package Configuration
  chipPackages: {
    type: mongoose.Schema.Types.Mixed,
    default: [
      { name: "Starter Pack", drishtiCost: 3, chipReward: 3 },
      { name: "Basic Pack", drishtiCost: 10, chipReward: 10 },
      { name: "Premium Pack", drishtiCost: 50, chipReward: 55 },
      { name: "VIP Pack", drishtiCost: 100, chipReward: 120 }
    ]
  },

  // Daily Claim Configuration
  dailyClaim: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      enabled: true,
      baseReward: 5, // Base chips per day
      streakBonuses: {
        3: 1.5, // 50% bonus on day 3
        7: 2.0, // 100% bonus on day 7
        14: 2.5, // 150% bonus on day 14
        30: 3.0  // 200% bonus on day 30
      }
    }
  },

  // Withdrawal Fee Configuration (3% total)
  withdrawalFees: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      enabled: true,
      charityFee: 1, // 1%
      liquidityFee: 1, // 1%
      platformFee: 1, // 1%
      charityWallet: '0x0000000000000000000000000000000000000000',
      liquidityWallet: '0x0000000000000000000000000000000000000000',
      platformWallet: '0x0000000000000000000000000000000000000000'
    }
  },

  // DRISHTI Token Configuration
  drishtiToken: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      contractAddress: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      symbol: 'DRISHTI',
      adminWallet: '0x0000000000000000000000000000000000000000'
    }
  },

  // Referral System Configuration
  referralSystem: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      enabled: true,
      referralReward: 1, // DRISHTI tokens per verified referral
      signupBonus: 1, // DRISHTI tokens for new users
      minTapsRequired: 100, // Minimum taps for referral eligibility
      maxDailyReferrals: 50 // Max referrals that can be processed per day per user
    }
  },

  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Settings", SettingsSchema);
