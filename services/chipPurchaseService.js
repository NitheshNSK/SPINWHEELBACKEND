const Web3 = require('web3');
const ChipPackage = require('../models/ChipPackage');
const ChipPurchase = require('../models/ChipPurchase');
const User = require('../models/User');
const { getSettings } = require('./settingsService');

// Initialize Web3 (you'll need to configure this with your provider)
const web3 = new Web3(process.env.WEB3_PROVIDER_URL || 'https://bsc-dataseed1.binance.org:443');

class ChipPurchaseService {

  // Get available chip packages
  async getAvailablePackages() {
    try {
      const settings = await getSettings();
      return settings.chipPackages.filter(pkg => pkg.isActive !== false);
    } catch (error) {
      console.error('Error fetching chip packages:', error);
      throw new Error('Failed to fetch chip packages');
    }
  }

  // Create purchase order
  async createPurchaseOrder(userId, wallet, packageIndex) {
    try {
      const settings = await getSettings();
      const chipPackages = settings.chipPackages;

      if (packageIndex < 0 || packageIndex >= chipPackages.length) {
        throw new Error('Invalid package selected');
      }

      const selectedPackage = chipPackages[packageIndex];

      // Create purchase record
      const purchase = new ChipPurchase({
        userId,
        wallet: wallet.toLowerCase(),
        packageId: null, // Using index from settings instead
        drishtiAmount: selectedPackage.drishtiCost,
        chipAmount: selectedPackage.chipReward,
        status: 'pending'
      });

      await purchase.save();

      return {
        purchaseId: purchase._id,
        package: selectedPackage,
        drishtiRequired: selectedPackage.drishtiCost,
        chipsToReceive: selectedPackage.chipReward,
        adminWallet: settings.drishtiToken.adminWallet
      };
    } catch (error) {
      console.error('Error creating purchase order:', error);
      throw error;
    }
  }

  // Verify and complete purchase
  async completePurchase(purchaseId, transactionHash) {
    try {
      const purchase = await ChipPurchase.findById(purchaseId);
      if (!purchase) {
        throw new Error('Purchase order not found');
      }

      if (purchase.status !== 'pending') {
        throw new Error('Purchase already processed');
      }

      // Verify transaction on blockchain
      const isValid = await this.verifyTransaction(
        transactionHash,
        purchase.wallet,
        purchase.drishtiAmount
      );

      if (!isValid) {
        purchase.status = 'failed';
        await purchase.save();
        throw new Error('Transaction verification failed');
      }

      // Update user chip balance
      const user = await User.findById(purchase.userId);
      if (!user) {
        throw new Error('User not found');
      }

      user.chipBalance += purchase.chipAmount;
      await user.save();

      // Update purchase record
      purchase.status = 'completed';
      purchase.transactionHash = transactionHash;
      purchase.completedAt = new Date();
      await purchase.save();

      return {
        success: true,
        newChipBalance: user.chipBalance,
        chipsAdded: purchase.chipAmount
      };

    } catch (error) {
      console.error('Error completing purchase:', error);
      throw error;
    }
  }

  // Verify blockchain transaction
  async verifyTransaction(txHash, fromWallet, expectedAmount) {
    try {
      const settings = await getSettings();
      const receipt = await web3.eth.getTransactionReceipt(txHash);

      if (!receipt || !receipt.status) {
        return false;
      }

      const transaction = await web3.eth.getTransaction(txHash);

      // Basic verification
      const isCorrectSender = transaction.from.toLowerCase() === fromWallet.toLowerCase();
      const isCorrectReceiver = transaction.to.toLowerCase() === settings.drishtiToken.adminWallet.toLowerCase();

      // Note: For ERC-20 transactions, you'd need to decode the transaction data
      // to verify the actual token transfer amount. This is a simplified version.

      return isCorrectSender && isCorrectReceiver && receipt.status;

    } catch (error) {
      console.error('Error verifying transaction:', error);
      return false;
    }
  }

  // Get user purchase history
  async getUserPurchaseHistory(userId, limit = 10) {
    try {
      const purchases = await ChipPurchase.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit);

      return purchases;
    } catch (error) {
      console.error('Error fetching purchase history:', error);
      throw error;
    }
  }
}

module.exports = new ChipPurchaseService();
