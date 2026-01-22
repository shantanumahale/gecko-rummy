# 🚀 Free Deployment Guide

This guide shows you how to deploy your prediction platform for **free indefinitely** with minimal users.

## 🎯 Best Free Hosting Options

### Option 1: Render.com (Recommended) ⭐

**Why Render?**
- ✅ Free tier includes web services
- ✅ Supports Node.js and static sites
- ✅ WebSocket support
- ✅ Auto-deploy from GitHub
- ✅ Free SSL certificates
- ⚠️ Spins down after 15 min inactivity (cold starts)

#### Backend Deployment on Render

1. **Push code to GitHub**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

2. **Create Render account** at https://render.com

3. **Create New Web Service**
   - Connect your GitHub repository
   - Select the `backend` folder as root directory
   - Configure:
     - **Name**: prediction-platform-backend
     - **Environment**: Node
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Plan**: Free

4. **Add Environment Variables**
   - `PORT`: 5001 (or leave default)
   - `JWT_SECRET`: your_secure_random_string_here
   - `NODE_ENV`: production
   - `INITIAL_COINS`: 1000
   - `COIN_REPLENISH_AMOUNT`: 500
   - `COIN_REPLENISH_INTERVAL_HOURS`: 6

5. **Deploy** - Render will automatically deploy

#### Frontend Deployment on Render

1. **Update frontend API URLs**

Create `frontend/.env.production`:
```env
VITE_API_URL=https://your-backend-name.onrender.com/api
VITE_SOCKET_URL=https://your-backend-name.onrender.com
```

2. **Create New Static Site**
   - Connect same GitHub repository
   - Select the `frontend` folder
   - Configure:
     - **Name**: prediction-platform-frontend
     - **Build Command**: `npm install && npm run build`
     - **Publish Directory**: `dist`
     - **Plan**: Free

3. **Deploy** - Your frontend will be live!

---

### Option 2: Railway.app

**Why Railway?**
- ✅ $5 free credit monthly
- ✅ No sleep/cold starts
- ✅ Better for WebSocket apps
- ✅ Simple deployment

#### Steps:

1. **Sign up** at https://railway.app
2. **New Project** → Deploy from GitHub
3. **Add variables** (same as Render)
4. **Deploy both services**

---

### Option 3: Vercel (Frontend) + Render (Backend)

**Best for:** Fastest frontend performance

#### Frontend on Vercel:

1. **Sign up** at https://vercel.com
2. **Import Git Repository**
3. **Configure**:
   - Root Directory: `frontend`
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Add Environment Variables**:
   - `VITE_API_URL`: Your Render backend URL
   - `VITE_SOCKET_URL`: Your Render backend URL
5. **Deploy**

#### Backend on Render:
- Follow Render backend steps above

---

### Option 4: Fly.io

**Why Fly.io?**
- ✅ Free tier includes 3 VMs
- ✅ No cold starts
- ✅ Global edge network

#### Steps:

1. **Install Fly CLI**
```bash
curl -L https://fly.io/install.sh | sh
```

2. **Login**
```bash
fly auth login
```

3. **Deploy Backend**
```bash
cd backend
fly launch
# Follow prompts, select free tier
fly secrets set JWT_SECRET=your_secret_here
fly deploy
```

4. **Deploy Frontend**
```bash
cd frontend
fly launch
fly deploy
```

---

## 📝 Pre-Deployment Checklist

### Backend Changes:

1. **Update CORS in [`backend/server.js`](backend/server.js)**:
```javascript
const io = socketIo(server, {
  cors: {
    origin: [
      'http://localhost:3000',
      'https://your-frontend-url.onrender.com',
      'https://your-frontend-url.vercel.app'
    ],
    methods: ['GET', 'POST']
  }
});

app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://your-frontend-url.onrender.com',
    'https://your-frontend-url.vercel.app'
  ]
}));
```

2. **Add production check**:
```javascript
const PORT = process.env.PORT || 5001;
```

### Frontend Changes:

1. **Create production env file** `frontend/.env.production`:
```env
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SOCKET_URL=https://your-backend.onrender.com
```

2. **Update [`frontend/src/services/api.js`](frontend/src/services/api.js)**:
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
```

3. **Update [`frontend/src/services/socket.js`](frontend/src/services/socket.js)**:
```javascript
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
```

---

## 🔧 Important Notes

### Data Persistence
⚠️ **Current implementation uses in-memory storage** - data will be lost on restart!

**Solutions:**
1. **Free MongoDB Atlas** (Recommended)
   - 512MB free forever
   - Add mongoose to backend
   - Replace in-memory Maps with MongoDB collections

2. **Free PostgreSQL on Render**
   - 90-day free trial
   - Add pg library
   - Create database schema

3. **Supabase** (PostgreSQL + Auth)
   - Free tier: 500MB database
   - Built-in authentication
   - Real-time subscriptions

### Cold Starts (Render Free Tier)
- Backend sleeps after 15 min inactivity
- First request takes 30-60 seconds to wake up
- **Solution**: Use a free uptime monitor like:
  - UptimeRobot (https://uptimerobot.com)
  - Ping your backend every 14 minutes

### WebSocket Considerations
- Ensure your hosting supports WebSocket connections
- Render, Railway, and Fly.io all support WebSockets
- Some free tiers may have connection limits

---

## 🎯 Recommended Setup for Free Forever

**Best Combination:**
1. **Backend**: Render.com (Free Web Service)
2. **Frontend**: Vercel (Free Static Hosting)
3. **Database**: MongoDB Atlas (Free 512MB)
4. **Uptime Monitor**: UptimeRobot (Keep backend awake)

**Total Cost**: $0/month
**Limitations**: 
- Cold starts on backend (30-60s first load)
- 512MB database storage
- Limited to ~100 concurrent users

---

## 📊 Scaling Beyond Free Tier

When you outgrow free tier:

**Budget Options ($5-10/month):**
- Railway: $5/month (no cold starts)
- Render: $7/month (always-on)
- DigitalOcean: $5/month (VPS)

**Production Ready ($20-50/month):**
- AWS/GCP/Azure with load balancing
- Dedicated database instances
- CDN for static assets
- Redis for caching

---

## 🚀 Quick Deploy Commands

### Using Render (Recommended)

1. **Prepare for deployment**:
```bash
# Create .gitignore if not exists
echo "node_modules/
.env
*.log
.DS_Store
dist/" > .gitignore

# Initialize git
git init
git add .
git commit -m "Ready for deployment"
```

2. **Push to GitHub**:
```bash
# Create repo on GitHub first, then:
git remote add origin YOUR_REPO_URL
git push -u origin main
```

3. **Deploy on Render**:
   - Go to https://render.com
   - New → Web Service
   - Connect GitHub repo
   - Configure as shown above
   - Deploy!

---

## 🔐 Security for Production

Before going live:

1. **Change JWT_SECRET** to a strong random string
2. **Enable HTTPS** (automatic on Render/Vercel)
3. **Add rate limiting** to prevent abuse
4. **Validate all inputs** on backend
5. **Add CORS whitelist** for your frontend domain
6. **Use environment variables** for all secrets

---

## 📱 Testing Your Deployment

After deployment:

1. **Test backend health**:
```bash
curl https://your-backend.onrender.com/api/health
```

2. **Test frontend**:
   - Visit your frontend URL
   - Try registering a user
   - Create a prediction
   - Place a bet
   - Check WebSocket connection in browser console

3. **Monitor logs**:
   - Render: Dashboard → Logs
   - Vercel: Dashboard → Deployments → View Logs

---

## 🆘 Troubleshooting

**Backend won't start:**
- Check environment variables are set
- Verify Node.js version compatibility
- Check logs for errors

**Frontend can't connect to backend:**
- Verify VITE_API_URL is correct
- Check CORS settings in backend
- Ensure backend is running

**WebSocket not connecting:**
- Check VITE_SOCKET_URL
- Verify hosting supports WebSockets
- Check browser console for errors

**Data lost on restart:**
- Expected with in-memory storage
- Implement MongoDB Atlas for persistence

---

## 🎉 You're Ready to Deploy!

Choose your hosting platform and follow the steps above. Your prediction platform will be live and accessible worldwide for free!
