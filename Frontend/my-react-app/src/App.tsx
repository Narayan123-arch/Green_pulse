import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AuthScreen from "./components/AuthScreen";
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
          {/* Route for the Login / Sign In page */}
          <Route path="/" element={<AuthScreen />} />

          {/* Route for the Admin Panel Dashboard page */}
          <Route path="/admin" element={<AdminDashboardWrapper />} />

          {/* Route for the Citizen Reporting Dashboard page */}
          <Route path="/citizen" element={<CitizenDashboardWrapper />} />

          {/* Fallback: Redirect any unknown URLs back to the login page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;