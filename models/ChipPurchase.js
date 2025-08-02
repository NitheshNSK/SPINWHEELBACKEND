const mongoose = require("mongoose");

const ChipPurchaseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wallet: { type: String, required: true },
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChipPackage', required: true },
  drishtiAmount: { type: Number, required: true },
  chipAmount: { type: Number, required: true },
  transactionHash: { type: String }, // Blockchain transaction hash
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed'], 
    default: 'pending' 
  },
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

module.exports = mongoose.model("ChipPurchase", ChipPurchaseSchema);
