import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useStore from './store/useStore';
import Login from './components/Auth/Login';
import Dashboard from './components/Dashboard/Dashboard';
import PredictionDetail from './components/Predictions/PredictionDetail';
import CreatePrediction from './components/Predictions/CreatePrediction';
import MyBets from './components/MyBets/MyBets';
import Navbar from './components/Layout/Navbar';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, token } = useStore();
  return isAuthenticated || token ? children : <Navigate to="/login" />;
};

function App() {
  const { token, fetchUser, logout } = useStore();

  useEffect(() => {
    if (token) {
      fetchUser().catch(() => {
        logout();
      });
    }
  }, [token]);

  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route
            path="/*"
            element={
              <PrivateRoute>
                <Navbar />
                <div className="main-content">
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/prediction/:id" element={<PredictionDetail />} />
                    <Route path="/create" element={<CreatePrediction />} />
                    <Route path="/my-bets" element={<MyBets />} />
                  </Routes>
                </div>
              </PrivateRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
