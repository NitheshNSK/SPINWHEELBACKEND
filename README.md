# Lucky Wheel - Tap to Earn Game with DRISHTI Token Integration

A comprehensive Web3 spin wheel game backend with DRISHTI token integration, featuring tap-to-earn mechanics, daily claims, chip purchases, and provably fair gambling.

## 🎮 Features

- **Tap-to-Earn System**: Traditional tap gaming with reward multipliers
- **Lucky Wheel**: Provably fair spin wheel game with color-coded multipliers
- **DRISHTI Token Integration**: Native token for purchases and rewards
- **Chip Purchase System**: Buy chips with DRISHTI tokens to play spin wheel
- **Daily Claim System**: Streak-based daily rewards
- **Referral System**: Device-verified referral rewards
- **Real-time Socket.io**: Live game interactions
- **Withdrawal Fees**: Automatic distribution to charity, LP, and platform wallets

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.io
- **Blockchain**: Web3.js for DRISHTI token interactions
- **Authentication**: JWT with wallet signature verification

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud)
- DRISHTI token contract deployed on BSC/Ethereum

## ⚡ Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd SPINWHEEL
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Initialize Database

```bash
node scripts/initDatabase.js
```

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

## 🎯 Game Configuration

### Spin Wheel Settings
- **Total Segments**: 15
- **Green (x14)**: 1 segment (6.67% chance)
- **Red (x3)**: 7 segments (46.67% chance) 
- **Blue (x2)**: 7 segments (46.67% chance)
- **Daily Limit**: 10 spins per user
- **Minimum Bet**: 10 chips
- **Maximum Bet**: 1000 chips

### Chip Packages
| Package | DRISHTI Cost | Chips Received |
|---------|-------------|----------------|
| Starter | 3 DRISHTI   | 3 chips        |
| Basic   | 10 DRISHTI  | 10 chips       |
| Premium | 50 DRISHTI  | 55 chips       |
| VIP     | 100 DRISHTI | 120 chips      |

### Daily Claim Rewards
- **Base Reward**: 5 chips/day
- **Streak Bonuses**: 
  - Day 3: 50% bonus
  - Day 7: 100% bonus  
  - Day 14: 150% bonus
  - Day 30: 200% bonus

## 🔌 API Endpoints

### Authentication
All protected routes require `Authorization: Bearer <jwt_token>` header.

### Spin Wheel Routes (`/spinwheel`)

#### GET `/spinwheel/config`
Get spin wheel configuration
```json
{
  "success": true,
  "config": {
    "enabled": true,
    "dailySpinLimit": 10,
    "minBet": 10,
    "maxBet": 1000,
    "segments": [...]
  }
}
```

#### GET `/spinwheel/status`
Get user spin status
```json
{
  "success": true,
  "dailySpins": 3,
  "dailyLimit": 10,
  "spinsRemaining": 7,
  "chipBalance": 150,
  "resetTime": "2025-08-03T00:00:00.000Z"
}
```

#### POST `/spinwheel/spin`
Spin the wheel
```json
// Request
{
  "betAmount": 50,
  "selectedSegments": ["red", "blue"],
  "clientSeed": "optional_client_seed"
}

// Response
{
  "success": true,
  "result": {
    "betAmount": 50,
    "selectedSegments": ["red", "blue"],
    "resultSegment": "red",
    "resultMultiplier": 3,
    "isWin": true,
    "winAmount": 150,
    "netGain": 100,
    "segmentIndex": 8,
    "serverSeed": "abc123...",
    "nonce": 4
  }
}
```

#### GET `/spinwheel/history?limit=10`
Get spin history

### Chip Purchase Routes (`/chips`)

#### GET `/chips/packages`
Get available chip packages

#### POST `/chips/purchase`
Create purchase order
```json
// Request
{
  "packageIndex": 1
}

// Response  
{
  "success": true,
  "order": {
    "purchaseId": "64f7a...",
    "package": {
      "name": "Basic Pack",
      "drishtiCost": 10,
      "chipReward": 10
    },
    "adminWallet": "0x123..."
  }
}
```

#### POST `/chips/complete/:purchaseId`
Complete purchase with transaction hash
```json
// Request
{
  "transactionHash": "0xabc123..."
}

// Response
{
  "success": true,
  "result": {
    "newChipBalance": 160,
    "chipsAdded": 10
  }
}
```

### Daily Claim Routes (`/daily-claim`)

#### POST `/daily-claim/claim`
Claim daily reward

#### GET `/daily-claim/status`
Get claim status
```json
{
  "success": true,
  "status": {
    "canClaim": true,
    "currentStreak": 5,
    "potentialReward": 10,
    "streakMultiplier": 1.5,
    "hoursUntilNext": 0
  }
}
```

## 🔌 Socket.io Events

### Connection
```javascript
// Client connects
socket.emit('connect_user');
```

### Spin Wheel Events
```javascript
// Spin wheel
socket.emit('spin_wheel', {
  token: 'jwt_token',
  betAmount: 50,
  selectedSegments: ['red', 'blue'],
  clientSeed: 'optional'
});

// Listen for result
socket.on('spin_result', (data) => {
  console.log('Spin result:', data.result);
  console.log('New balance:', data.newChipBalance);
});

// Get spin history
socket.emit('get_spin_history', { token: 'jwt_token', limit: 5 });
socket.on('spin_history', (data) => {
  console.log('History:', data.history);
});
```

### Daily Claim Events
```javascript
// Claim daily reward
socket.emit('claim_daily', { token: 'jwt_token' });
socket.on('daily_claim_result', (result) => {
  console.log('Claimed:', result.rewardAmount, 'chips');
});

// Get claim status
socket.emit('get_claim_status', { token: 'jwt_token' });
socket.on('claim_status', (status) => {
  console.log('Can claim:', status.canClaim);
});
```

### Chip Purchase Events  
```javascript
// Get packages
socket.emit('get_chip_packages');
socket.on('chip_packages', (data) => {
  console.log('Packages:', data.packages);
});

// Create purchase order
socket.emit('create_purchase_order', { 
  token: 'jwt_token', 
  packageIndex: 1 
});
socket.on('purchase_order_created', (order) => {
  // Send DRISHTI to order.adminWallet
  // Then complete purchase with tx hash
});

// Complete purchase
socket.emit('complete_purchase', {
  purchaseId: 'order_id',
  transactionHash: '0xabc123...'
});
socket.on('purchase_completed', (result) => {
  console.log('Purchase completed:', result);
});
```

## 🔐 Security Features

### Provably Fair Gaming
- Server-side seed generation
- Client-side seed support
- Cryptographic hash verification
- Public audit trail

### Device Verification
- Browser fingerprinting
- IP address tracking
- One device per account for referrals
- Anti-fraud measures

### Rate Limiting
- Daily spin limits
- Weekly withdrawal limits
- Purchase cooldowns
- API rate limiting

## 💰 Tokenomics

### DRISHTI Token Flow
1. **Purchase**: Users send DRISHTI to admin wallet → Receive chips
2. **Withdrawal Fees**: 3% total (1% charity + 1% LP + 1% platform)
3. **Referral Rewards**: 1 DRISHTI per verified referral
4. **Signup Bonus**: 1 DRISHTI for new users

### Fee Distribution Example
```
Withdrawal of 1000 DRISHTI:
├── User receives: 970 DRISHTI (97%)
├── Charity wallet: 10 DRISHTI (1%)
├── Liquidity pool: 10 DRISHTI (1%)
└── Platform treasury: 10 DRISHTI (1%)
```

## 🚀 Deployment

### Production Environment
```bash
# Set environment variables
export NODE_ENV=production
export MONGO_URI=mongodb://your-cluster/spinwheel
export DRISHTI_CONTRACT_ADDRESS=0x...
export DRISHTI_ADMIN_WALLET=0x...

# Start with PM2
pm2 start server.js --name spinwheel-backend
```

### Docker Support
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

## 📊 Database Schema

### Core Models
- **User**: Wallet, chip balance, tap stats, referral data
- **SpinResult**: Individual spin outcomes with provably fair data
- **ChipPurchase**: DRISHTI token purchase transactions
- **DailyClaim**: Daily reward claim history
- **DeviceVerification**: Device fingerprints for referral system
- **Settings**: Configurable game parameters

## 🧪 Testing

```bash
# Run tests
npm test

# Test specific features
npm run test:spinwheel
npm run test:chips
npm run test:claims
```

## 📈 Monitoring

### Key Metrics
- Daily active users
- Total DRISHTI volume
- Spin win rates
- Referral conversion
- Chip purchase rates

### Admin Dashboard
- Real-time game statistics
- User management
- Transaction monitoring
- Settings configuration

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Join our Discord community
- Email: support@tap2earn.com

## 🚧 Roadmap

- [ ] Staking pools implementation
- [ ] VIP membership tiers  
- [ ] Tournament system
- [ ] Mobile app integration
- [ ] Multi-chain support
- [ ] NFT rewards integration

---

**Built with ❤️ for the Web3 gaming community**
