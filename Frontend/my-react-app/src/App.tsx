import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AuthScreen from "./components/AuthScreen";
// Added curly braces to match the named export from your AdminDashboard file
import { AdminDashboard } from "./components/AdminDashboard";

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Route for the Login / Sign In page */}
          <Route path="/" element={<AuthScreen />} />

          {/* Route for the Admin Panel Dashboard page */}
          <Route path="/admin" element={<AdminDashboard />} />

          {/* Optional: Redirect any unknown URLs back to the login page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;