import { useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand" onClick={() => navigate('/')}>
          <span className="brand-icon">🎯</span>
          <span className="brand-name">PredictBet</span>
        </div>

        <div className="navbar-menu">
          <button className="nav-link" onClick={() => navigate('/')}>
            Dashboard
          </button>
          <button className="nav-link" onClick={() => navigate('/my-bets')}>
            My Bets
          </button>
          <button className="nav-link" onClick={() => navigate('/create')}>
            Create
          </button>
        </div>

        <div className="navbar-user">
          <div className="user-coins">
            <span className="coin-icon">🪙</span>
            <span className="coin-amount">{user?.coins || 0}</span>
          </div>
          <div className="user-menu">
            <span className="username">{user?.username}</span>
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
