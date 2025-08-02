const crypto = require('crypto');
const DeviceVerification = require('../models/DeviceVerification');

class DeviceVerificationUtil {
  
  // Generate device fingerprint hash
  generateDeviceHash(deviceInfo) {
    const { userAgent, screenResolution, timezone, language, platform } = deviceInfo;
    
    const fingerprint = [
      userAgent || '',
      screenResolution || '',
      timezone || '',
      language || '',
      platform || ''
    ].join('|');
    
    return crypto.createHash('sha256').update(fingerprint).digest('hex');
  }
  
  // Verify device and check for duplicates
  async verifyDevice(userId, wallet, deviceInfo, ipAddress) {
    try {
      const deviceHash = this.generateDeviceHash(deviceInfo);
      
      // Check if device already exists
      const existingDevice = await DeviceVerification.findOne({ deviceHash });
      
      if (existingDevice && existingDevice.userId.toString() !== userId.toString()) {
        // Device already registered to another user
        return {
          isValid: false,
          isNewDevice: false,
          reason: 'Device already registered to another account',
          canReceiveReferralBonus: false
        };
      }
      
      if (existingDevice && existingDevice.userId.toString() === userId.toString()) {
        // Device already registered to same user - update last seen
        existingDevice.lastSeen = new Date();
        await existingDevice.save();
        
        return {
          isValid: true,
          isNewDevice: false,
          canReceiveReferralBonus: !existingDevice.referralBonusUsed,
          deviceVerification: existingDevice
        };
      }
      
      // New device - create verification record
      const deviceVerification = new DeviceVerification({
        userId,
        wallet: wallet.toLowerCase(),
        deviceHash,
        deviceInfo,
        ipAddress,
        isVerified: true,
        canReceiveReferralBonus: true,
        referralBonusUsed: false
      });
      
      await deviceVerification.save();
      
      return {
        isValid: true,
        isNewDevice: true,
        canReceiveReferralBonus: true,
        deviceVerification
      };
      
    } catch (error) {
      console.error('Error verifying device:', error);
      throw new Error('Device verification failed');
    }
  }
  
  // Mark referral bonus as used
  async markReferralBonusUsed(userId, deviceHash) {
    try {
      await DeviceVerification.updateOne(
        { userId, deviceHash },
        { 
          referralBonusUsed: true,
          canReceiveReferralBonus: false 
        }
      );
    } catch (error) {
      console.error('Error marking referral bonus as used:', error);
      throw error;
    }
  }
  
  // Get device verification for user
  async getUserDeviceVerification(userId) {
    try {
      return await DeviceVerification.findOne({ userId });
    } catch (error) {
      console.error('Error fetching device verification:', error);
      throw error;
    }
  }
  
  // Check if device can receive referral bonus
  async canReceiveReferralBonus(deviceHash) {
    try {
      const device = await DeviceVerification.findOne({ deviceHash });
      return device ? device.canReceiveReferralBonus : false;
    } catch (error) {
      console.error('Error checking referral bonus eligibility:', error);
      return false;
    }
  }
}

module.exports = new DeviceVerificationUtil();
