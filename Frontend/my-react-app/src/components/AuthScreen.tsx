import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Recycle, User, Loader2 } from 'lucide-react';

export default function AuthScreen() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (activeTab === 'signup') {
        // Validate password confirmation match
        if (password !== password2) {
          setError("Passwords do not match");
          setLoading(false);
          return;
        }

        const response = await fetch('http://localhost:8000/api/register/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username,
            email,
            password,
            password2,
            role: 'citizen'
          })
        });

        const data = await response.json();

        if (response.ok) {
          setSuccess("Registration successful! Please sign in with your username.");
          setActiveTab('signin');
          setPassword('');
          setPassword2('');
        } else {
          // Parse field error objects or generic strings
          if (typeof data === 'object') {
            const errorMsg = Object.entries(data)
              .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
              .join(' | ');
            setError(errorMsg || "Registration failed");
          } else {
            setError(data || "Registration failed");
          }
        }
      } else {
        // Sign In Flow (JWT login)
        const response = await fetch('http://localhost:8000/api/login/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username,
            password
          })
        });

        const tokenData = await response.json();

        if (!response.ok) {
          setError(tokenData.detail || "Invalid username or password");
          setLoading(false);
          return;
        }

        // Save JWT tokens in localStorage
        localStorage.setItem('accessToken', tokenData.access);
        localStorage.setItem('refreshToken', tokenData.refresh);

        // Fetch User Profile to get Role information
        const profileResponse = await fetch('http://localhost:8000/api/profile/', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${tokenData.access}`,
            'Content-Type': 'application/json',
          }
        });

        if (!profileResponse.ok) {
          setError("Failed to retrieve user profile credentials");
          setLoading(false);
          return;
        }

        const profileData = await profileResponse.json();
        localStorage.setItem('userRole', profileData.role);
        localStorage.setItem('username', profileData.username);

        // Route user depending on role
        if (profileData.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      console.error("Auth error:", err);
      setError("Cannot connect to backend server. Is Django running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#EBFBF5] flex flex-col items-center justify-center p-4 font-sans antialiased text-gray-800">
      
      {/* Header / Logo Section */}
      <div className="flex flex-col items-center mb-6 text-center">
        <div className="w-14 h-14 bg-[#059669] rounded-2xl flex items-center justify-center shadow-md mb-4 text-white">
          <Recycle className="w-8 h-8" strokeWidth={2.5} />
        </div>
        <h1 className="text-3xl font-extrabold text-[#0D2434] tracking-tight mb-1">
          Green Pulse
        </h1>
        <p className="text-[#475569] text-base font-medium">
          Connecting citizens to cleaner cities
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.04)] p-8 border border-gray-100/50">
        
        {/* Toggle Segmented Control */}
        <div className="grid grid-cols-2 p-1.5 bg-[#F1F5F9] rounded-xl mb-6">
          <button
            type="button"
            onClick={() => { setActiveTab('signin'); setError(''); setSuccess(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              activeTab === 'signin'
                ? 'bg-white text-[#059669] shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('signup'); setError(''); setSuccess(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              activeTab === 'signup'
                ? 'bg-white text-[#059669] shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Success & Error Messages */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-700">
            {success}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Username Field */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                <User className="w-5 h-5" />
              </span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Email Field (Signup only) */}
          {activeTab === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="email">
                Email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                  <Mail className="w-5 h-5" />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>
          )}

          {/* Password Field */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                <Lock className="w-5 h-5" />
              </span>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Confirm Password Field (Signup only) */}
          {activeTab === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="password-confirm">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  id="password-confirm"
                  type="password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] hover:shadow-[0_6px_16px_rgba(5,150,105,0.3)] active:scale-[0.99] flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {activeTab === 'signin' ? 'Signing In...' : 'Registering...'}
              </>
            ) : (
              activeTab === 'signin' ? 'Sign In' : 'Sign Up'
            )}
          </button>
        </form>

        {/* Divider line */}
        <div className="relative my-6 border-t border-gray-100"></div>
      </div>

      {/* Helper Footer Information */}
      <div className="w-full max-w-md mt-4">
        <div className="bg-white/60 backdrop-blur-sm rounded-xl py-2.5 px-4 border border-white/40 text-center">
          <p className="text-xs font-medium text-slate-600">
            Citizens can sign up for free. Officials use authorized accounts.
          </p>
        </div>
        <p className="text-center text-xs font-medium text-slate-500 mt-6 tracking-wide">
          Reporting waste made easy for a cleaner Nepal
        </p>
      </div>

    </div>
  );
}