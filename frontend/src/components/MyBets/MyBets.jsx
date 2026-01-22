import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';

const MyBets = () => {
  const navigate = useNavigate();
  const { userBets, fetchUserBets, loading } = useStore();

  useEffect(() => {
    fetchUserBets();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'status-active';
      case 'closed': return 'status-closed';
      case 'resolved': return 'status-resolved';
      default: return '';
    }
  };

  const calculatePotentialWin = (bet) => {
    if (bet.status !== 'active') return null;
    
    const option = bet.prediction.odds?.find(o => o.id === bet.optionId);
    if (!option) return null;
    
    return Math.floor(bet.amount * parseFloat(option.odds));
  };

  return (
    <div className="my-bets">
      <button className="btn-back" onClick={() => navigate('/')}>
        ← Back to Dashboard
      </button>

      <div className="my-bets-header">
        <h1>My Bets</h1>
        <p>Track all your predictions and winnings</p>
      </div>

      {loading ? (
        <div className="loading">Loading your bets...</div>
      ) : userBets.length === 0 ? (
        <div className="empty-state">
          <p>You haven't placed any bets yet</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Browse Predictions
          </button>
        </div>
      ) : (
        <div className="bets-list">
          {userBets.map((bet, index) => {
            const potentialWin = calculatePotentialWin(bet);
            
            return (
              <div 
                key={index} 
                className="bet-card"
                onClick={() => navigate(`/prediction/${bet.predictionId}`)}
              >
                <div className="bet-header">
                  <h3>{bet.predictionTitle}</h3>
                  <span className={`status-badge ${getStatusColor(bet.status)}`}>
                    {bet.status}
                  </span>
                </div>

                <div className="bet-details">
                  <div className="bet-option">
                    <span className="label">Your Choice:</span>
                    <span className="value">{bet.optionText}</span>
                  </div>

                  <div className="bet-amount">
                    <span className="label">Bet Amount:</span>
                    <span className="value">{bet.amount} coins</span>
                  </div>

                  {potentialWin && (
                    <div className="potential-win">
                      <span className="label">Potential Win:</span>
                      <span className="value win">{potentialWin} coins</span>
                    </div>
                  )}

                  {bet.status === 'resolved' && (
                    <div className={`result ${bet.isWinner ? 'winner' : 'loser'}`}>
                      {bet.isWinner ? (
                        <>
                          <span className="result-icon">🎉</span>
                          <span className="result-text">You Won!</span>
                        </>
                      ) : (
                        <>
                          <span className="result-icon">😔</span>
                          <span className="result-text">Better luck next time</span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="bet-footer">
                  <span className="bet-date">
                    Placed: {new Date(bet.placedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyBets;
