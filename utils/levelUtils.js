const LevelConfig = require('../models/LevelConfig');

let levelCache = null;

async function initializeLevelCache() {
  try {
    const levels = await LevelConfig.find({}).sort({ level: 1 });
    levelCache = levels;
    console.log(`Loaded ${levels.length} level configurations`);
  } catch (error) {
    console.error('Error initializing level cache:', error);
    // Create default levels as fallback
    levelCache = createDefaultLevels();
  }
}

function createDefaultLevels() {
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
  return levels;
}

async function getLevelDataFromDB(totalTaps) {
  if (!levelCache) {
    await initializeLevelCache();
  }

  let currentLevel = 1;
  let rewardMultiplier = 1;

  for (const levelData of levelCache) {
    if (totalTaps >= levelData.requiredTaps) {
      currentLevel = levelData.level;
      rewardMultiplier = levelData.multiplier;
    } else {
      break;
    }
  }

  return {
    level: currentLevel,
    rewardMultiplier: rewardMultiplier
  };
}

function getNextLevelInfo(totalTaps) {
  if (!levelCache) {
    return { nextLevel: 2, tapsNeeded: 1000 };
  }

  for (const levelData of levelCache) {
    if (totalTaps < levelData.requiredTaps) {
      return {
        nextLevel: levelData.level,
        tapsNeeded: levelData.requiredTaps - totalTaps
      };
    }
  }

  // Max level reached
  return {
    nextLevel: levelCache[levelCache.length - 1].level,
    tapsNeeded: 0
  };
}

async function getLevelDataFromDB(totalTaps) {
  const levels = await LevelConfig.find().sort({ tapsRequired: 1 });

  let level = 1;
  let rewardMultiplier = 1.0;

  for (let l of levels) {
    if (totalTaps >= l.tapsRequired) {
      level = l.level;
      rewardMultiplier = l.rewardMultiplier;
    } else {
      break;
    }
  }

  return { level, rewardMultiplier };
}

module.exports = {
  getLevelDataFromDB,
  getNextLevelInfo,
  initializeLevelCache
};