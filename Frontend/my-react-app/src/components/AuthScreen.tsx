import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Recycle, User, Loader2, RefreshCw, Clock } from 'lucide-react';

export default function AuthScreen() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'forgot_request' | 'forgot_reset' | 'google_otp'>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Password Recovery States
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  // OTP Countdown Timer (10 min = 600 seconds)
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Google Login & OTP Verification States
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [googleOtpEmail, setGoogleOtpEmail] = useState('');
  const [googleOtp, setGoogleOtp] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Countdown timer effect
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = setInterval(() => {
      setOtpCountdown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCountdown]);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (activeTab === 'signup') {

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
          setError("Please enter a valid email address (e.g. user@example.com)");
          setLoading(false);
          return;
        }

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
          setSuccess("Registration successful! Please sign in with your username or email.");
          setActiveTab('signin');
          setPassword('');
          setPassword2('');
        } else {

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

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (username.includes('@') && !emailRegex.test(username.trim())) {
          setError("Please enter a valid email address (e.g. user@example.com) or username.");
          setLoading(false);
          return;
        }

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
          setError(tokenData.detail || tokenData.error || "Invalid username/email or password");
          setLoading(false);
          return;
        }


        localStorage.setItem('accessToken', tokenData.access);
        localStorage.setItem('refreshToken', tokenData.refresh);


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

  const handleRequestOTP = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/forgot-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoveryEmail })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess("✅ OTP sent! Check your email inbox (including spam).");
        setActiveTab('forgot_reset');
        setOtpCountdown(600); // start 10-minute countdown
      } else {
        setError(data.error || data.detail || "Failed to send reset code.");
      }
    } catch (err) {
      console.error(err);
      setError("Cannot connect to backend server. Is Django running?");
    } finally {
      setLoading(false);
    }
  }, [recoveryEmail]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== newPasswordConfirm) {
      setError("Passwords do not match");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/reset-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recoveryEmail,
          otp,
          new_password: newPassword,
          new_password_confirm: newPasswordConfirm
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || "Password reset successful! Please sign in with your new password.");
        setActiveTab('signin');
        setOtp('');
        setNewPassword('');
        setNewPasswordConfirm('');
        setOtpCountdown(0);
      } else {
        setError(data.error || data.detail || "Failed to reset password.");
      }
    } catch (err) {
      console.error(err);
      setError("Cannot connect to backend server. Is Django running?");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (googleEmail: string) => {
    setError('');
    setSuccess('');
    setLoading(true);
    setShowGoogleModal(false);

    try {
      const response = await fetch('http://localhost:8000/api/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_token: `mock_id_token_${googleEmail}`,
          email: googleEmail,
          name: googleEmail.split('@')[0]
        })
      });

      const tokenData = await response.json();

      if (!response.ok) {
        setError(tokenData.error || tokenData.detail || "Google Sign-In failed");
        setLoading(false);
        return;
      }

      if (tokenData.requires_verification) {
        setGoogleOtpEmail(tokenData.email || googleEmail);
        setActiveTab('google_otp');
        setSuccess(`✅ Verification code sent to ${tokenData.email || googleEmail}. Check your email.`);
        setOtpCountdown(600);
        return;
      }

      if (tokenData.tokens) {
        localStorage.setItem('accessToken', tokenData.tokens.access);
        localStorage.setItem('refreshToken', tokenData.tokens.refresh);
        localStorage.setItem('userRole', tokenData.user.role);
        localStorage.setItem('username', tokenData.user.username);

        if (tokenData.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      console.error("Google Auth error:", err);
      setError("Cannot connect to backend server. Is Django running?");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmGoogleOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!googleOtp || googleOtp.length !== 6) {
      setError("Please enter a valid 6-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: googleOtpEmail,
          otp: googleOtp
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || data.detail || "Verification failed");
        setLoading(false);
        return;
      }

      if (data.tokens) {
        localStorage.setItem('accessToken', data.tokens.access);
        localStorage.setItem('refreshToken', data.tokens.refresh);
        localStorage.setItem('userRole', data.user.role);
        localStorage.setItem('username', data.user.username);

        if (data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      } else {
        setError("Authentication response invalid.");
      }
    } catch (err) {
      console.error("OTP verification error:", err);
      setError("Cannot connect to backend server. Is Django running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#EBFBF5] flex flex-col items-center justify-center p-4 font-sans antialiased text-gray-800">

      <div className="flex flex-col items-center mb-6 text-center">
        <div className="w-14 h-14 bg-[#059669] rounded-2xl flex items-center justify-center shadow-md mb-4 text-white">
          <Recycle className="w-8 h-8" strokeWidth={2.5} />
        </div>
        <h1 className="text-3xl font-extrabold text-[#0D2434] tracking-tight mb-1">
          SafaCity
        </h1>
        <p className="text-[#475569] text-base font-medium">
          Connecting citizens to cleaner cities
        </p>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.04)] p-8 border border-gray-100/50">

        {/* Tab Switcher - only show for Sign In & Sign Up */}
        {(activeTab === 'signin' || activeTab === 'signup') && (
          <div className="grid grid-cols-2 p-1.5 bg-[#F1F5F9] rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setActiveTab('signin'); setError(''); setSuccess(''); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${activeTab === 'signin'
                  ? 'bg-white text-[#059669] shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
                }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('signup'); setError(''); setSuccess(''); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${activeTab === 'signup'
                  ? 'bg-white text-[#059669] shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
                }`}
            >
              Sign Up
            </button>
          </div>
        )}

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

        {/* 1. Sign In & Sign Up Forms */}
        {(activeTab === 'signin' || activeTab === 'signup') && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="username">
                {activeTab === 'signin' ? 'Email or Username' : 'Username'}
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
                  placeholder={activeTab === 'signin' ? 'you@example.com or username' : 'Enter your username'}
                  required
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>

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

              {activeTab === 'signin' && (
                <div className="flex items-center justify-between mt-4 px-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 accent-[#059669] rounded border-gray-300 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors">
                      Remember Me
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('forgot_request');
                      setError('');
                      setSuccess('');
                    }}
                    className="text-sm font-semibold text-[#059669] hover:text-blue-600 hover:underline transition-all"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </div>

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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] hover:shadow-[0_6px_16px_rgba(5,150,105,0.3)] active:scale-[0.99] flex items-center justify-center gap-2"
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
        )}

        {/* 2. Request OTP Form */}
        {activeTab === 'forgot_request' && (
          <form onSubmit={handleRequestOTP} className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold text-[#0D2434]">Recover Password</h2>
              <p className="text-xs text-gray-500 mt-1">
                Enter your email address and we'll send you a 6-digit OTP code to verify.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="recovery-email">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                  <Mail className="w-5 h-5" />
                </span>
                <input
                  id="recovery-email"
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Code...
                </>
              ) : (
                'Send Reset Code'
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('signin');
                setError('');
                setSuccess('');
              }}
              className="w-full text-center text-xs font-semibold text-[#059669] hover:text-[#047857] transition-colors mt-2"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* 3. Reset Password Form */}
        {activeTab === 'forgot_reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="text-center mb-2">
              <h2 className="text-lg font-bold text-[#0D2434]">Enter OTP & Reset</h2>
              <p className="text-xs text-gray-500 mt-1">
                A 6-digit code was sent to <strong className="text-[#059669]">{recoveryEmail}</strong>.
                Check your inbox (and spam folder).
              </p>
            </div>

            {/* OTP Countdown Timer */}
            <div className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold ${
              otpCountdown > 60
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : otpCountdown > 0
                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                : 'bg-red-50 text-red-600 border border-red-200'
            }`}>
              <Clock className="w-3.5 h-3.5" />
              {otpCountdown > 0
                ? <span>OTP expires in <strong>{formatCountdown(otpCountdown)}</strong></span>
                : <span>OTP expired — please request a new one</span>
              }
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="otp-code">
                6-Digit Verification Code
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 tracking-[0.5em] text-center text-xl font-bold transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="new-password">
                New Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="new-password-confirm">
                Confirm New Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  id="new-password-confirm"
                  type="password"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otpCountdown === 0}
              className="w-full py-3 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Resetting Password...
                </>
              ) : (
                'Reset Password'
              )}
            </button>

            {/* Resend OTP */}
            <button
              type="button"
              disabled={loading || otpCountdown > 540} // allow resend after 1 min
              onClick={() => handleRequestOTP()}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-[#059669] hover:text-[#047857] disabled:opacity-40 disabled:cursor-not-allowed transition-colors mt-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {otpCountdown > 540 ? `Resend available in ${formatCountdown(otpCountdown - 540)}` : 'Resend OTP'}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('forgot_request');
                setError('');
                setSuccess('');
                setOtpCountdown(0);
              }}
              className="w-full text-center text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors"
            >
              ← Back to enter email
            </button>
          </form>
        )}

        {/* 4. Google OTP Verification Form */}
        {activeTab === 'google_otp' && (
          <form onSubmit={handleConfirmGoogleOTP} className="space-y-4">
            <div className="text-center mb-2">
              <div className="inline-flex items-center justify-center p-3 bg-[#EBFBF5] rounded-full mb-2">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09a7.11 7.11 0 0 1 0-4.18V7.07H2.18a11.99 11.99 0 0 0 0 9.86l3.66-2.84z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              </div>
              <h2 className="text-lg font-bold text-[#0D2434]">Confirm Google Account</h2>
              <p className="text-xs text-gray-500 mt-1">
                A 6-digit confirmation code was emailed to <strong className="text-[#059669]">{googleOtpEmail}</strong>.
              </p>
            </div>

            {/* OTP Countdown Timer */}
            <div className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold ${
              otpCountdown > 60
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : otpCountdown > 0
                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                : 'bg-red-50 text-red-600 border border-red-200'
            }`}>
              <Clock className="w-3.5 h-3.5" />
              {otpCountdown > 0
                ? <span>OTP code expires in <strong>{formatCountdown(otpCountdown)}</strong></span>
                : <span>OTP code expired — request a new code</span>
              }
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="google-otp-code">
                6-Digit Verification Code
              </label>
              <input
                id="google-otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={googleOtp}
                onChange={(e) => setGoogleOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 tracking-[0.5em] text-center text-xl font-bold transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCountdown === 0}
              className="w-full py-3 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying Email...
                </>
              ) : (
                'Confirm & Sign In'
              )}
            </button>

            {/* Resend Code */}
            <button
              type="button"
              disabled={loading || otpCountdown > 540}
              onClick={() => handleGoogleLogin(googleOtpEmail)}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-[#059669] hover:text-[#047857] disabled:opacity-40 disabled:cursor-not-allowed transition-colors mt-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {otpCountdown > 540 ? `Resend available in ${formatCountdown(otpCountdown - 540)}` : 'Resend Verification Code'}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('signin');
                setError('');
                setSuccess('');
                setOtpCountdown(0);
              }}
              className="w-full text-center text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors"
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        {/* Google Login Button */}
        {(activeTab === 'signin' || activeTab === 'signup') && (
          <>
            <div className="relative my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <span className="relative px-3 bg-white text-xs text-gray-500 font-semibold tracking-wider uppercase">
                or
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              className="w-full py-2.5 px-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-3 active:scale-[0.99]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09a7.11 7.11 0 0 1 0-4.18V7.07H2.18a11.99 11.99 0 0 0 0 9.86l3.66-2.84z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>
          </>
        )}

      </div>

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

      {/* Google Email Input Modal */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity duration-300">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 flex flex-col p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shadow-sm">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09a7.11 7.11 0 0 1 0-4.18V7.07H2.18a11.99 11.99 0 0 0 0 9.86l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Sign in with Google</h3>
                  <p className="text-[11px] text-gray-500 font-medium">Continue to SafaCity</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowGoogleModal(false);
                  setCustomGoogleEmail('');
                }}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center text-sm font-bold transition-colors"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                const trimmedEmail = customGoogleEmail.trim();
                if (trimmedEmail && emailRegex.test(trimmedEmail)) {
                  handleGoogleLogin(trimmedEmail);
                } else {
                  setError('Please enter a valid Google email address.');
                }
              }}
              className="space-y-4 mt-2"
            >
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="google-email-input">
                  Google Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="google-email-input"
                    type="email"
                    autoFocus
                    value={customGoogleEmail}
                    onChange={(e) => setCustomGoogleEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] focus:bg-white text-gray-900 placeholder-gray-400 text-sm transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#059669] disabled:opacity-50 text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] active:scale-[0.99] flex items-center justify-center gap-2 text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </form>

            <p className="text-[11px] text-gray-400 text-center mt-4 leading-relaxed">
              A 6-digit confirmation code will be sent to your email to verify account ownership.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}