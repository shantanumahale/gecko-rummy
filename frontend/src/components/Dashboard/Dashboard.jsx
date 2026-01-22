import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';
import PredictionCard from '../Predictions/PredictionCard';
import socketService from '../../services/socket';

const Dashboard = () => {
  const navigate = useNavigate();
  const { 
    predictions, 
    user, 
    fetchPredictions, 
    claimCoins,
    getRandomBonus,
    addNewPrediction,
    loading 
  } = useStore();

  const [filter, setFilter] = useState('active');
  const [canClaim, setCanClaim] = useState(false);
  const [nextClaimTime, setNextClaimTime] = useState(0);

  useEffect(() => {
    fetchPredictions({ status: filter === 'all' ? undefined : filter });

    // Listen for new predictions
    socketService.on('new_prediction', (prediction) => {
      addNewPrediction(prediction);
    });

    return () => {
      socketService.removeAllListeners('new_prediction');
    };
  }, [filter]);

  useEffect(() => {
    // Check coin claim status
    const checkClaimStatus = async () => {
      if (user) {
        try {
          const response = await fetch('/api/coins/claim-status', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          const data = await response.json();
          setCanClaim(data.canClaim);
          setNextClaimTime(data.nextClaimTime);
        } catch (error) {
          console.error('Failed to check claim status:', error);
        }
      }
    };

    checkClaimStatus();
    const interval = setInterval(checkClaimStatus, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [user]);

  const handleClaimCoins = async () => {
    const result = await claimCoins();
    if (result.success) {
      alert(`You claimed ${result.data.amount} coins!`);
      setCanClaim(false);
    } else {
      alert(result.message || 'Failed to claim coins');
    }
  };

  const handleRandomBonus = async () => {
    const result = await getRandomBonus();
    if (result.success) {
      alert(`You won ${result.bonus} bonus coins! 🎉`);
    } else {
      alert(result.message || 'Failed to get bonus');
    }
  };

  const formatTimeRemaining = (ms) => {
    if (ms <= 0) return 'Available now!';
    
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="user-info">
          <h1>Welcome, {user?.username}!</h1>
          <div className="coin-display">
            <span className="coin-icon">🪙</span>
            <span className="coin-amount">{user?.coins || 0}</span>
            <span className="coin-label">coins</span>
          </div>
        </div>

        <div className="header-actions">
          <button className="btn-primary" onClick={() => navigate('/create')}>
            + Create Prediction
          </button>
          <button className="btn-secondary" onClick={() => navigate('/my-bets')}>
            My Bets
          </button>
        </div>
      </div>

      <div className="coin-actions">
        <div className="coin-action-card">
          <h3>Free Coins</h3>
          <p>Claim free coins every 6 hours</p>
          {canClaim ? (
            <button className="btn-claim" onClick={handleClaimCoins}>
              Claim 500 Coins
            </button>
          ) : (
            <div className="claim-timer">
              Next claim in: {formatTimeRemaining(nextClaimTime)}
            </div>
          )}
        </div>

        <div className="coin-action-card">
          <h3>Random Bonus</h3>
          <p>Try your luck for bonus coins!</p>
          <button className="btn-bonus" onClick={handleRandomBonus}>
            🎲 Get Random Bonus
          </button>
        </div>

        <div className="stats-card">
          <h3>Your Stats</h3>
          <div className="stats-grid">
            <div className="stat">
              <span className="stat-value">{user?.betsPlaced || 0}</span>
              <span className="stat-label">Bets Placed</span>
            </div>
            <div className="stat">
              <span className="stat-value">{user?.totalWinnings || 0}</span>
              <span className="stat-label">Total Winnings</span>
            </div>
          </div>
        </div>
      </div>

      <div className="predictions-section">
        <div className="section-header">
          <h2>Predictions</h2>
          <div className="filter-buttons">
            <button 
              className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
              onClick={() => setFilter('active')}
            >
              Active
            </button>
            <button 
              className={`filter-btn ${filter === 'closed' ? 'active' : ''}`}
              onClick={() => setFilter('closed')}
            >
              Closed
            </button>
            <button 
              className={`filter-btn ${filter === 'resolved' ? 'active' : ''}`}
              onClick={() => setFilter('resolved')}
            >
              Resolved
            </button>
            <button 
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading predictions...</div>
        ) : predictions.length === 0 ? (
          <div className="empty-state">
            <p>No predictions found</p>
            <button className="btn-primary" onClick={() => navigate('/create')}>
              Create the first one!
            </button>
          </div>
        ) : (
          <div className="predictions-grid">
            {predictions.map((prediction) => (
              <PredictionCard key={prediction.id} prediction={prediction} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
