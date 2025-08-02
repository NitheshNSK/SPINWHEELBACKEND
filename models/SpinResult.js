const mongoose = require("mongoose");

const SpinResultSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wallet: { type: String, required: true },
  wheelId: { type: mongoose.Schema.Types.ObjectId, ref: 'SpinWheel', required: true },
  
  // Bet details
  betAmount: { type: Number, required: true }, // Chips bet
  selectedSegments: [{ type: String }], // Colors user bet on ['red', 'blue']
  
  // Spin result
  resultSegment: { type: String, required: true }, // Winning color
  resultMultiplier: { type: Number, required: true }, // Winning multiplier
  segmentIndex: { type: Number, required: true }, // Physical segment that won (0-14)
  
  // Payout
  isWin: { type: Boolean, required: true },
  winAmount: { type: Number, default: 0 }, // Chips won
  netGain: { type: Number, required: true }, // winAmount - betAmount
  
  // Provably fair
  serverSeed: { type: String, required: true },
  clientSeed: { type: String, default: '' },
  nonce: { type: Number, required: true },
  
  // Metadata
  dailySpinCount: { type: Number, required: true }, // User's spin # for the day
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("SpinResult", SpinResultSchema);
