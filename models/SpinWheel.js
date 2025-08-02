const mongoose = require("mongoose");

const SpinWheelSchema = new mongoose.Schema({
  name: { type: String, required: true, default: "Lucky Wheel" },
  segments: [{
    color: { type: String, required: true }, // 'green', 'red', 'blue'
    multiplier: { type: Number, required: true }, // x14, x3, x2
    count: { type: Number, required: true }, // Number of segments with this config
    probability: { type: Number, required: true } // Calculated probability
  }],
  totalSegments: { type: Number, default: 15 },
  minBet: { type: Number, default: 10 }, // Minimum chips to spin
  maxBet: { type: Number, default: 1000 }, // Maximum chips to spin
  dailySpinLimit: { type: Number, default: 10 }, // Max spins per day per user
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Default wheel configuration
SpinWheelSchema.pre('save', function(next) {
  if (this.isNew && this.segments.length === 0) {
    this.segments = [
      { color: 'green', multiplier: 14, count: 1, probability: 1/15 },
      { color: 'red', multiplier: 3, count: 7, probability: 7/15 },
      { color: 'blue', multiplier: 2, count: 7, probability: 7/15 }
    ];
  }
  next();
});

module.exports = mongoose.model("SpinWheel", SpinWheelSchema);
