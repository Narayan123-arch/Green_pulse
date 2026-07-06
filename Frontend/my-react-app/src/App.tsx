import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AuthScreen from "./components/AuthScreen";
// Added curly braces to match the named export from your AdminDashboard file
import { AdminDashboard } from "./components/AdminDashboard";

// Created a wrapper component so useNavigate is safely executed within the Router context
function DashboardWrapper() {
  const navigate = useNavigate();

  return (
    <AdminDashboard onSignOut={() => navigate("/", { replace: true })} />
  );
}

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Route for the Login / Sign In page */}
          <Route path="/" element={<AuthScreen />} />

          {/* Route for the Admin Panel Dashboard page */}
          <Route path="/admin" element={<DashboardWrapper />} />

          {/* Optional: Redirect any unknown URLs back to the login page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;