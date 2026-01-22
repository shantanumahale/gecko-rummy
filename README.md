# 🎯 PredictBet - Real-Time Prediction Platform

A full-stack real-time prediction and betting platform where users can create predictions on anything and bet using virtual coins. Features include real-time updates via WebSocket, coin replenishment system, and a complete betting marketplace.

## ✨ Features

### Core Features
- 🔐 **User Authentication** - Secure registration and login system with JWT
- 🎲 **Create Predictions** - Users can create prediction markets on any topic
- 💰 **Virtual Coin System** - Bet with virtual coins (no real money)
- ⏰ **Coin Replenishment** - Claim free coins every 6 hours
- 🎰 **Random Bonus** - Get random bonus coins (10-100 coins)
- 📊 **Real-Time Updates** - Live betting updates via WebSocket
- 🏆 **Betting System** - Place bets on prediction outcomes
- 📈 **Dynamic Odds** - Odds update based on betting pool
- 🎯 **Prediction Resolution** - Creators can resolve predictions
- 📱 **Responsive Design** - Works on desktop and mobile

### User Features
- View all active, closed, and resolved predictions
- Filter predictions by status and category
- Track personal betting history
- View statistics (total winnings, bets placed)
- Real-time coin balance updates
- Leaderboard system

## 🏗️ Project Structure

```
gecko-rummy/
├── backend/
│   ├── models/
│   │   ├── User.js              # User model with coin management
│   │   └── Prediction.js        # Prediction model with betting logic
│   ├── services/
│   │   ├── authService.js       # Authentication service
│   │   ├── predictionService.js # Prediction management
│   │   └── coinService.js       # Coin management service
│   ├── routes/
│   │   ├── auth.js              # Auth endpoints
│   │   ├── predictions.js       # Prediction endpoints
│   │   └── coins.js             # Coin endpoints
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── server.js                # Express + Socket.IO server
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Auth/
    │   │   │   └── Login.jsx           # Login/Register component
    │   │   ├── Dashboard/
    │   │   │   └── Dashboard.jsx       # Main dashboard
    │   │   ├── Predictions/
    │   │   │   ├── PredictionCard.jsx  # Prediction card component
    │   │   │   ├── PredictionDetail.jsx # Detailed prediction view
    │   │   │   └── CreatePrediction.jsx # Create prediction form
    │   │   ├── MyBets/
    │   │   │   └── MyBets.jsx          # User's betting history
    │   │   └── Layout/
    │   │       └── Navbar.jsx          # Navigation bar
    │   ├── services/
    │   │   ├── api.js              # API client
    │   │   └── socket.js           # WebSocket client
    │   ├── store/
    │   │   └── useStore.js         # Zustand state management
    │   ├── styles/
    │   │   └── index.css           # Global styles
    │   ├── App.jsx                 # Main app component
    │   └── main.jsx                # Entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the example:
```bash
cp .env.example .env
```

4. Configure your `.env` file:
```env
PORT=5001
JWT_SECRET=your_secret_key_here_change_in_production
NODE_ENV=development
INITIAL_COINS=1000
COIN_REPLENISH_AMOUNT=500
COIN_REPLENISH_INTERVAL_HOURS=6
```

5. Start the backend server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

The backend will run on `http://localhost:5001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `GET /api/auth/leaderboard` - Get top users

### Predictions
- `GET /api/predictions` - Get all predictions (with filters)
- `GET /api/predictions/:id` - Get single prediction
- `POST /api/predictions` - Create prediction (protected)
- `POST /api/predictions/:id/bet` - Place bet (protected)
- `POST /api/predictions/:id/resolve` - Resolve prediction (protected)
- `GET /api/predictions/user/bets` - Get user's bets (protected)
- `GET /api/predictions/meta/categories` - Get all categories

### Coins
- `POST /api/coins/claim` - Claim free coins (protected)
- `GET /api/coins/claim-status` - Check claim status (protected)
- `POST /api/coins/random-bonus` - Get random bonus (protected)

## 🔌 WebSocket Events

### Client → Server
- `authenticate` - Authenticate socket connection
- `join_prediction` - Join prediction room
- `leave_prediction` - Leave prediction room
- `bet_placed` - Notify bet placed
- `prediction_resolved` - Notify prediction resolved
- `prediction_created` - Notify new prediction

### Server → Client
- `authenticated` - Authentication successful
- `authentication_error` - Authentication failed
- `bet_update` - New bet placed notification
- `prediction_update` - Prediction data updated
- `prediction_resolved` - Prediction resolved notification
- `new_prediction` - New prediction created
- `coin_balance_update` - User coin balance updated

## 🎮 How to Use

### For Users

1. **Register/Login**
   - Create an account or login
   - Start with 1000 coins

2. **Browse Predictions**
   - View active predictions on the dashboard
   - Filter by status (active, closed, resolved)
   - Click on any prediction to see details

3. **Place Bets**
   - Select a prediction
   - Choose an option
   - Enter bet amount
   - Confirm bet

4. **Manage Coins**
   - Claim free coins every 6 hours
   - Try random bonus for extra coins
   - Track your balance in the navbar

5. **Track Bets**
   - View all your bets in "My Bets"
   - See potential winnings
   - Check resolved bet results

### For Creators

1. **Create Prediction**
   - Click "Create Prediction"
   - Enter title and description
   - Add at least 2 options
   - Set end time and category
   - Submit

2. **Resolve Prediction**
   - Wait for betting period to end
   - Select the winning option
   - Payouts are automatically distributed

## 🎨 Features Explained

### Coin System
- **Initial Coins**: 1000 coins on registration
- **Free Claim**: 500 coins every 6 hours
- **Random Bonus**: 10-100 coins per try
- **Betting**: Use coins to place bets
- **Winnings**: Earn coins from winning bets

### Betting Mechanics
- **Pool-based**: All bets go into a pool
- **Dynamic Odds**: Odds change based on betting distribution
- **Winner Takes All**: Winning pool splits the total pool proportionally
- **Real-time Updates**: See bets as they happen

### Prediction Lifecycle
1. **Active**: Users can place bets
2. **Closed**: Betting period ended, awaiting resolution
3. **Resolved**: Winner declared, payouts distributed

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Frontend
- **React** - UI library
- **Vite** - Build tool
- **Zustand** - State management
- **React Router** - Routing
- **Socket.IO Client** - WebSocket client
- **Axios** - HTTP client

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected API routes
- Token verification middleware
- Secure WebSocket authentication

## 📝 Development Notes

### In-Memory Storage
The current implementation uses in-memory storage for simplicity. For production:
- Replace with a database (MongoDB, PostgreSQL, etc.)
- Add data persistence
- Implement proper session management

### Future Enhancements
- [ ] Database integration
- [ ] User profiles and avatars
- [ ] Prediction comments and discussions
- [ ] Advanced statistics and analytics
- [ ] Social features (follow users, share predictions)
- [ ] Email notifications
- [ ] Mobile app
- [ ] Admin panel
- [ ] Prediction categories with images
- [ ] Search and advanced filtering

## 🐛 Troubleshooting

### Backend won't start
- Check if port 5000 is available
- Verify all dependencies are installed
- Check `.env` file configuration

### Frontend won't connect
- Ensure backend is running
- Check CORS settings
- Verify API URL in frontend config

### WebSocket not working
- Check firewall settings
- Verify Socket.IO versions match
- Check browser console for errors

## 📄 License

MIT License - feel free to use this project for learning or building your own prediction platform!

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📧 Support

For issues or questions, please open an issue on the repository.

---

**Happy Predicting! 🎯**
