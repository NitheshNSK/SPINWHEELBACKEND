const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Settings = require('../models/Settings');
const ChipPackage = require('../models/ChipPackage');
const LevelConfig = require('../models/LevelConfig');
const EarningMilestone = require('../models/EarningMilestone');

dotenv.config();

async function initializeDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Initialize Settings
    console.log('⚙️ Initializing settings...');
    const existingSettings = await Settings.findOne({});
    if (!existingSettings) {
      const settings = new Settings({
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
      console.log('✅ Settings initialized');
    } else {
      console.log('⚠️ Settings already exist, skipping...');
    }

    // Initialize Chip Packages
    console.log('💰 Initializing chip packages...');
    const chipPackageCount = await ChipPackage.countDocuments();
    if (chipPackageCount === 0) {
      const chipPackages = [
        {
          name: 'Starter Pack',
          description: 'Perfect for beginners',
          chipAmount: 100,
          priceUSD: 1.99,
          bonusChips: 10,
          isActive: true,
          sortOrder: 1
        },
        {
          name: 'Standard Pack',
          description: 'Best value for regular players',
          chipAmount: 500,
          priceUSD: 9.99,
          bonusChips: 100,
          isActive: true,
          sortOrder: 2
        },
        {
          name: 'Premium Pack',
          description: 'For serious players',
          chipAmount: 1000,
          priceUSD: 19.99,
          bonusChips: 250,
          isActive: true,
          sortOrder: 3
        },
        {
          name: 'VIP Pack',
          description: 'Ultimate experience',
          chipAmount: 5000,
          priceUSD: 99.99,
          bonusChips: 1500,
          isActive: true,
          sortOrder: 4
        }
      ];
      await ChipPackage.insertMany(chipPackages);
      console.log('✅ Chip packages initialized');
    } else {
      console.log('⚠️ Chip packages already exist, skipping...');
    }

    // Initialize Level Configuration
    console.log('🎯 Initializing level configuration...');
    const levelCount = await LevelConfig.countDocuments();
    if (levelCount === 0) {
      const levels = [];
      for (let i = 1; i <= 50; i++) {
        levels.push({
          level: i,
          requiredTaps: Math.floor(1000 * Math.pow(1.5, i - 1)),
          reward: Math.floor(50 * Math.pow(1.2, i - 1)),
          multiplier: 1 + (i - 1) * 0.1,
          dailyTapLimit: 2000 + (i - 1) * 100
        });
      }
      await LevelConfig.insertMany(levels);
      console.log('✅ Level configurations initialized');
    } else {
      console.log('⚠️ Level configurations already exist, skipping...');
    }

    // Initialize Earning Milestones
    console.log('🏆 Initializing earning milestones...');
    const milestoneCount = await EarningMilestone.countDocuments();
    if (milestoneCount === 0) {
      const milestones = [
        { title: 'First Spin', description: 'Complete your first wheel spin', requirement: 1, reward: 50, type: 'spins' },
        { title: 'Lucky 7', description: 'Complete 7 wheel spins', requirement: 7, reward: 100, type: 'spins' },
        { title: 'Spin Master', description: 'Complete 50 wheel spins', requirement: 50, reward: 500, type: 'spins' },
        { title: 'First Win', description: 'Win your first spin', requirement: 1, reward: 75, type: 'wins' },
        { title: 'Lucky Streak', description: 'Win 10 spins', requirement: 10, reward: 300, type: 'wins' },
        { title: 'High Roller', description: 'Win 1000 chips in total', requirement: 1000, reward: 200, type: 'total_winnings' },
        { title: 'Chip Collector', description: 'Accumulate 5000 chips', requirement: 5000, reward: 1000, type: 'chip_balance' },
        { title: 'Daily Player', description: 'Play for 7 consecutive days', requirement: 7, reward: 300, type: 'daily_streak' }
      ];
      await EarningMilestone.insertMany(milestones);
      console.log('✅ Earning milestones initialized');
    } else {
      console.log('⚠️ Earning milestones already exist, skipping...');
    }

    console.log('🎉 Database initialization completed successfully!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the initialization
initializeDatabase();

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Settings = require('../models/Settings');
const SpinWheel = require('../models/SpinWheel');

dotenv.config();

async function initDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to MongoDB');
    
    // Initialize Settings if not exists
    const existingSettings = await Settings.findOne({});
    if (!existingSettings) {
      const defaultSettings = new Settings({
        // Basic settings
        min: 10,
        max: 1000,
        feePercent: 3,
        charity: 1,
        lp: 1,
        platform: 1,
        rewardAmount: 1,
        minTaps: 100,
        signupBonus: 1,
        maxPerDay: 10,
        dailyLimit: 2000,
        baseReward: 0.001,
        cooldownMs: 50,
        
        // Spin Wheel Configuration
        spinWheel: {
          enabled: true,
          dailySpinLimit: 10,
          minBet: 10,
          maxBet: 1000,
          segments: [
            { color: 'green', multiplier: 14, count: 1 },
            { color: 'red', multiplier: 3, count: 7 },
            { color: 'blue', multiplier: 2, count: 7 }
          ]
        },
        
        // Chip Package Configuration
        chipPackages: [
          { name: "Starter Pack", drishtiCost: 3, chipReward: 3 },
          { name: "Basic Pack", drishtiCost: 10, chipReward: 10 },
          { name: "Premium Pack", drishtiCost: 50, chipReward: 55 },
          { name: "VIP Pack", drishtiCost: 100, chipReward: 120 }
        ],
        
        // Daily Claim Configuration
        dailyClaim: {
          enabled: true,
          baseReward: 5,
          streakBonuses: {
            3: 1.5,
            7: 2.0,
            14: 2.5,
            30: 3.0
          }
        },
        
        // Withdrawal Fee Configuration
        withdrawalFees: {
          enabled: true,
          charityFee: 1,
          liquidityFee: 1,
          platformFee: 1,
          charityWallet: process.env.CHARITY_WALLET || '0x0000000000000000000000000000000000000000',
          liquidityWallet: process.env.LIQUIDITY_WALLET || '0x0000000000000000000000000000000000000000',
          platformWallet: process.env.PLATFORM_WALLET || '0x0000000000000000000000000000000000000000'
        },
        
        // DRISHTI Token Configuration
        drishtiToken: {
          contractAddress: process.env.DRISHTI_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
          decimals: 18,
          symbol: 'DRISHTI',
          adminWallet: process.env.DRISHTI_ADMIN_WALLET || '0x0000000000000000000000000000000000000000'
        },
        
        // Referral System Configuration
        referralSystem: {
          enabled: true,
          referralReward: 1,
          signupBonus: 1,
          minTapsRequired: 100,
          maxDailyReferrals: 50
        }
      });
      
      await defaultSettings.save();
      console.log('✅ Default settings created');
    } else {
      console.log('⚠️ Settings already exist, skipping...');
    }
    
    // Initialize Spin Wheel if not exists
    const existingWheel = await SpinWheel.findOne({});
    if (!existingWheel) {
      const defaultWheel = new SpinWheel({
        name: 'Lucky Wheel',
        segments: [
          { color: 'green', multiplier: 14, count: 1, probability: 1/15 },
          { color: 'red', multiplier: 3, count: 7, probability: 7/15 },
          { color: 'blue', multiplier: 2, count: 7, probability: 7/15 }
        ],
        totalSegments: 15,
        minBet: 10,
        maxBet: 1000,
        dailySpinLimit: 10,
        isActive: true
      });
      
      await defaultWheel.save();
      console.log('✅ Default spin wheel created');
    } else {
      console.log('⚠️ Spin wheel already exists, skipping...');
    }
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run if called directly
if (require.main === module) {
  initDatabase();
}

module.exports = initDatabase;
