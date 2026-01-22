import { useNavigate } from 'react-router-dom';

const PredictionCard = ({ prediction }) => {
  const navigate = useNavigate();

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'status-active';
      case 'closed': return 'status-closed';
      case 'resolved': return 'status-resolved';
      default: return '';
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const end = new Date(prediction.endTime);
    const diff = end - now;

    if (diff <= 0) return 'Ended';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h remaining`;
    }
    return `${hours}h ${minutes}m remaining`;
  };

  return (
    <div 
      className="prediction-card"
      onClick={() => navigate(`/prediction/${prediction.id}`)}
    >
      <div className="prediction-header">
        <div className="prediction-title-section">
          <h3>{prediction.title}</h3>
          <span className={`status-badge ${getStatusColor(prediction.status)}`}>
            {prediction.status}
          </span>
        </div>
        <span className="category-badge">{prediction.category}</span>
      </div>

      <p className="prediction-description">{prediction.description}</p>

      <div className="prediction-stats">
        <div className="stat">
          <span className="stat-label">Total Pool</span>
          <span className="stat-value">{prediction.totalCoins} coins</span>
        </div>
        <div className="stat">
          <span className="stat-label">Total Bets</span>
          <span className="stat-value">{prediction.totalBets}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Time</span>
          <span className="stat-value">{getTimeRemaining()}</span>
        </div>
      </div>

      <div className="prediction-options">
        {prediction.odds?.map((option) => (
          <div key={option.id} className="option-preview">
            <span className="option-text">{option.text}</span>
            <div className="option-stats">
              <span className="option-percentage">{option.percentage}%</span>
              <span className="option-odds">{option.odds}x</span>
            </div>
          </div>
        ))}
      </div>

      {prediction.status === 'resolved' && prediction.winningOptionId && (
        <div className="winner-banner">
          Winner: {prediction.options.find(o => o.id === prediction.winningOptionId)?.text}
        </div>
      )}
    </div>
  );
};

export default PredictionCard;
