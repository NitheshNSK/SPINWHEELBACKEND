const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { decrypt } = require("../utils/crypto");
const User = require("../models/User");
const { getLevelDataFromDB } = require("../utils/levelUtils");
const { handleReferralProgress } = require("../services/referralService");
const { getSettings } = require("../services/settingsService");
const spinWheelService = require("../services/spinWheelService");
const dailyClaimService = require("../services/dailyClaimService");
const chipPurchaseService = require("../services/chipPurchaseService");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    // STEP 1: Authenticate user on connect_user
    socket.on("connect_user", async () => {
      console.log("User connected:", socket.id);
    });

    // STEP 2: Tap event handler
    socket.on("tap", async ({ token }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        const settings = await getSettings();
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);

        let user = await User.findOne({ wallet: wallet.toLowerCase() });
        if (!user) return socket.emit("error", { message: "User not found" });

        // ✅ Check if 24h passed since last reset
        const now = new Date();
        const nextResetTime = new Date(
          user.lastTapReset.getTime() + 24 * 60 * 60 * 1000
        );

        if (now >= nextResetTime) {
          user.dailyTapsLeft = settings.dailyLimit;
          user.lastTapReset = now;
        }

        if (user.dailyTapsLeft <= 0) {
          return socket.emit("limit_reached", {
            message: "You’ve reached your daily tap limit.",
            nextTapAvailableAt: nextResetTime,
          });
        }

        // ➕ Tap logic
        const baseReward = settings.baseReward;

        user.totalTaps += 1;
        user.dailyTapsLeft -= 1;

        const { level, rewardMultiplier } = await getLevelDataFromDB(
          user.totalTaps
        );
        const reward = parseFloat((baseReward * rewardMultiplier).toFixed(6));

        const levelUp = level > user.level;
        user.level = level;
        user.rewardBalance += reward;

        // 🎁 Referral reward logic
        await handleReferralProgress(user);

        await user.save();

        socket.emit("update_stats", {
          reward,
          level,
          totalTaps: user.totalTaps,
          rewardBalance: user.rewardBalance,
          dailyTapsLeft: user.dailyTapsLeft,
          nextReset: new Date(
            user.lastTapReset.getTime() + 24 * 60 * 60 * 1000
          ),
        });

        if (levelUp) {
          socket.emit("level_up", { newLevel: level });
        }
      } catch (err) {
        console.error("Tap error:", err);
        socket.emit("error", { message: "Tap failed" });
      }
    });

    // SPIN WHEEL EVENT HANDLERS
    
    // Spin the wheel
    socket.on("spin_wheel", async ({ token, betAmount, selectedSegments, clientSeed }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);
        const user = await User.findOne({ wallet: wallet.toLowerCase() });
        
        if (!user) return socket.emit("error", { message: "User not found" });
        
        const spinResult = await spinWheelService.spinWheel(
          user._id, 
          wallet, 
          betAmount, 
          selectedSegments, 
          clientSeed
        );
        
        socket.emit("spin_result", {
          result: spinResult,
          newChipBalance: user.chipBalance + (spinResult.isWin ? spinResult.winAmount : 0) - betAmount
        });
        
      } catch (err) {
        console.error("Spin wheel error:", err);
        socket.emit("error", { message: err.message });
      }
    });
    
    // Get spin history
    socket.on("get_spin_history", async ({ token, limit }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);
        const user = await User.findOne({ wallet: wallet.toLowerCase() });
        
        if (!user) return socket.emit("error", { message: "User not found" });
        
        const history = await spinWheelService.getRecentSpins(user._id, limit || 10);
        socket.emit("spin_history", { history });
        
      } catch (err) {
        console.error("Get spin history error:", err);
        socket.emit("error", { message: "Failed to fetch spin history" });
      }
    });
    
    // DAILY CLAIM EVENT HANDLERS
    
    // Claim daily reward
    socket.on("claim_daily", async ({ token }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);
        const user = await User.findOne({ wallet: wallet.toLowerCase() });
        
        if (!user) return socket.emit("error", { message: "User not found" });
        
        const claimResult = await dailyClaimService.processDailyClaim(user._id, wallet);
        socket.emit("daily_claim_result", claimResult);
        
      } catch (err) {
        console.error("Daily claim error:", err);
        socket.emit("error", { message: err.message });
      }
    });
    
    // Get daily claim status
    socket.on("get_claim_status", async ({ token }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);
        const user = await User.findOne({ wallet: wallet.toLowerCase() });
        
        if (!user) return socket.emit("error", { message: "User not found" });
        
        const status = await dailyClaimService.getClaimStatus(user._id);
        socket.emit("claim_status", status);
        
      } catch (err) {
        console.error("Get claim status error:", err);
        socket.emit("error", { message: "Failed to fetch claim status" });
      }
    });
    
    // CHIP PURCHASE EVENT HANDLERS
    
    // Get available chip packages
    socket.on("get_chip_packages", async () => {
      try {
        const packages = await chipPurchaseService.getAvailablePackages();
        socket.emit("chip_packages", { packages });
      } catch (err) {
        console.error("Get chip packages error:", err);
        socket.emit("error", { message: "Failed to fetch chip packages" });
      }
    });
    
    // Create purchase order
    socket.on("create_purchase_order", async ({ token, packageIndex }) => {
      try {
        if (!token) return socket.emit("error", { message: "Token required" });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const wallet = decrypt(decoded.data);
        const user = await User.findOne({ wallet: wallet.toLowerCase() });
        
        if (!user) return socket.emit("error", { message: "User not found" });
        
        const order = await chipPurchaseService.createPurchaseOrder(user._id, wallet, packageIndex);
        socket.emit("purchase_order_created", order);
        
      } catch (err) {
        console.error("Create purchase order error:", err);
        socket.emit("error", { message: err.message });
      }
    });
    
    // Complete purchase with transaction hash
    socket.on("complete_purchase", async ({ purchaseId, transactionHash }) => {
      try {
        const result = await chipPurchaseService.completePurchase(purchaseId, transactionHash);
        socket.emit("purchase_completed", result);
      } catch (err) {
        console.error("Complete purchase error:", err);
        socket.emit("error", { message: err.message });
      }
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });
}

module.exports = { initSocket };
