import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';
import socketService from '../../services/socket';

const PredictionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { 
    currentPrediction, 
    user, 
    fetchPrediction, 
    placeBet, 
    resolvePrediction,
    updatePredictionFromSocket,
    loading 
  } = useStore();

  const [selectedOption, setSelectedOption] = useState(null);
  const [betAmount, setBetAmount] = useState('');
  const [showResolve, setShowResolve] = useState(false);

  useEffect(() => {
    fetchPrediction(id);

    // Listen for real-time updates
    socketService.on('prediction_update', (prediction) => {
      if (prediction.id === id) {
        updatePredictionFromSocket(prediction);
      }
    });

    socketService.on('bet_update', (data) => {
      console.log('New bet placed:', data);
    });

    return () => {
      socketService.leavePrediction(id);
      socketService.removeAllListeners('prediction_update');
      socketService.removeAllListeners('bet_update');
    };
  }, [id]);

  const handlePlaceBet = async () => {
    if (!selectedOption || !betAmount || betAmount <= 0) {
      alert('Please select an option and enter a valid amount');
      return;
    }

    const amount = parseInt(betAmount);
    if (amount > user.coins) {
      alert('Insufficient coins');
      return;
    }

    const result = await placeBet(id, selectedOption, amount);
    if (result.success) {
      setBetAmount('');
      setSelectedOption(null);
      alert('Bet placed successfully!');
    } else {
      alert(result.message || 'Failed to place bet');
    }
  };

  const handleResolve = async (optionId) => {
    if (!window.confirm('Are you sure you want to resolve this prediction?')) {
      return;
    }

    const result = await resolvePrediction(id, optionId);
    if (result.success) {
      setShowResolve(false);
      alert('Prediction resolved successfully!');
    } else {
      alert(result.message || 'Failed to resolve prediction');
    }
  };

  if (loading || !currentPrediction) {
    return <div className="loading">Loading prediction...</div>;
  }

  const isCreator = user?.id === currentPrediction.creatorId;
  const canBet = currentPrediction.status === 'active' && new Date() < new Date(currentPrediction.endTime);
  const canResolve = isCreator && currentPrediction.status === 'closed';

  return (
    <div className="prediction-detail">
      <button className="btn-back" onClick={() => navigate('/')}>
        ← Back to Predictions
      </button>

      <div className="prediction-detail-header">
        <div>
          <h1>{currentPrediction.title}</h1>
          <p className="prediction-detail-description">{currentPrediction.description}</p>
        </div>
        <span className={`status-badge status-${currentPrediction.status}`}>
          {currentPrediction.status}
        </span>
      </div>

      <div className="prediction-info-grid">
        <div className="info-card">
          <span className="info-label">Total Pool</span>
          <span className="info-value">{currentPrediction.totalCoins} coins</span>
        </div>
        <div className="info-card">
          <span className="info-label">Total Bets</span>
          <span className="info-value">{currentPrediction.totalBets}</span>
        </div>
        <div className="info-card">
          <span className="info-label">Category</span>
          <span className="info-value">{currentPrediction.category}</span>
        </div>
        <div className="info-card">
          <span className="info-label">Ends At</span>
          <span className="info-value">
            {new Date(currentPrediction.endTime).toLocaleString()}
          </span>
        </div>
      </div>

      <div className="options-section">
        <h2>Options</h2>
        <div className="options-list">
          {currentPrediction.odds?.map((option) => (
            <div 
              key={option.id} 
              className={`option-card ${selectedOption === option.id ? 'selected' : ''} ${
                currentPrediction.winningOptionId === option.id ? 'winner' : ''
              }`}
              onClick={() => canBet && setSelectedOption(option.id)}
            >
              <div className="option-header">
                <h3>{option.text}</h3>
                {currentPrediction.winningOptionId === option.id && (
                  <span className="winner-badge">🏆 Winner</span>
                )}
              </div>
              
              <div className="option-stats-detail">
                <div className="stat-item">
                  <span className="stat-label">Odds</span>
                  <span className="stat-value">{option.odds}x</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Pool Share</span>
                  <span className="stat-value">{option.percentage}%</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total Bets</span>
                  <span className="stat-value">{option.totalBets}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total Coins</span>
                  <span className="stat-value">{option.totalCoins}</span>
                </div>
              </div>

              {canResolve && (
                <button 
                  className="btn-resolve"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleResolve(option.id);
                  }}
                >
                  Mark as Winner
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {canBet && (
        <div className="betting-section">
          <h2>Place Your Bet</h2>
          <div className="betting-form">
            <div className="form-group">
              <label>Your Balance: {user?.coins || 0} coins</label>
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                placeholder="Enter bet amount"
                min="1"
                max={user?.coins || 0}
              />
            </div>
            <button 
              className="btn-primary"
              onClick={handlePlaceBet}
              disabled={!selectedOption || !betAmount || loading}
            >
              {loading ? 'Placing Bet...' : 'Place Bet'}
            </button>
          </div>
          {!selectedOption && (
            <p className="hint-text">Select an option above to place your bet</p>
          )}
        </div>
      )}

      {currentPrediction.status === 'closed' && !canResolve && (
        <div className="info-banner">
          Betting has closed. Waiting for resolution...
        </div>
      )}
    </div>
  );
};

export default PredictionDetail;
