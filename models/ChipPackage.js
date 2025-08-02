const mongoose = require("mongoose");

const ChipPackageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  drishtiCost: { type: Number, required: true }, // Cost in DRISHTI tokens
  chipReward: { type: Number, required: true }, // Chips received
  isActive: { type: Boolean, default: true },
  description: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("ChipPackage", ChipPackageSchema);
