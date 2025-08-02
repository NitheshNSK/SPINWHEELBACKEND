const mongoose = require("mongoose");

const DailyClaimSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wallet: { type: String, required: true },
  
  claimDate: { type: Date, required: true },
  streakDay: { type: Number, required: true }, // 1, 2, 3, etc.
  rewardAmount: { type: Number, required: true }, // Chips or tokens claimed
  rewardType: { type: String, enum: ['chips', 'drishti'], default: 'chips' },
  
  // Bonus for consecutive days
  isStreakBonus: { type: Boolean, default: false },
  bonusMultiplier: { type: Number, default: 1 },
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("DailyClaim", DailyClaimSchema);
