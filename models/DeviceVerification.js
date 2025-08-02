const mongoose = require("mongoose");

const DeviceVerificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wallet: { type: String, required: true },
  
  deviceHash: { type: String, required: true, unique: true }, // Hashed device fingerprint
  deviceInfo: {
    userAgent: String,
    screenResolution: String,
    timezone: String,
    language: String,
    platform: String
  },
  
  ipAddress: { type: String, required: true },
  isVerified: { type: Boolean, default: true },
  
  // Referral eligibility
  canReceiveReferralBonus: { type: Boolean, default: true },
  referralBonusUsed: { type: Boolean, default: false },
  
  createdAt: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now }
});

module.exports = mongoose.model("DeviceVerification", DeviceVerificationSchema);
