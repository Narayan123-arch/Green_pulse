import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AuthScreen from "./components/AuthScreen";
import LandingPage from "./components/LandingPage";
import { AdminDashboard } from "./components/AdminDashboard";
import { CitizenDashboard } from "./components/CitizenDashboard";

// Wrapper to pass clean navigate actions to the Admin Dashboard
function AdminDashboardWrapper() {
  const navigate = useNavigate();
  return (
    <AdminDashboard onSignOut={() => navigate("/", { replace: true })} />
  );
}

// Wrapper to pass clean navigate actions to the Citizen Dashboard
function CitizenDashboardWrapper() {
  const navigate = useNavigate();
  return (
    <CitizenDashboard onSignOut={() => navigate("/", { replace: true })} />
  );
}

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Landing Page - app entry point */}
          <Route path="/" element={<LandingPage />} />

          {/* Auth Screen - sign in / sign up / forgot password */}
          <Route path="/auth" element={<AuthScreen />} />

          {/* Route for the Admin Panel Dashboard page */}
          <Route path="/admin" element={<AdminDashboardWrapper />} />

          {/* Route for the Citizen Reporting Dashboard page */}
          <Route path="/dashboard" element={<CitizenDashboardWrapper />} />

          {/* Fallback: Redirect any unknown URLs back to landing page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;