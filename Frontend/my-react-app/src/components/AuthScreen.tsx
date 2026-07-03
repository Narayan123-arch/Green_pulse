import React, { useState } from 'react';
import { Mail, Lock, Building2, ShieldCheck, Recycle } from 'lucide-react';

export default function AuthScreen() {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle authentication logic here
    console.log(`Submitting ${activeTab} for:`, { email, password });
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
            onClick={() => setActiveTab('signin')}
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
            onClick={() => setActiveTab('signup')}
            className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              activeTab === 'signup'
                ? 'bg-white text-[#059669] shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Sign Up (Citizen)
          </button>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Field */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5" htmlFor="email">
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
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5" htmlFor="password">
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
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] text-gray-900 placeholder-gray-400 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-[#059669] text-white font-bold rounded-xl hover:bg-[#047857] transition-all shadow-[0_4px_12px_rgba(5,150,105,0.2)] hover:shadow-[0_6px_16px_rgba(5,150,105,0.3)] active:scale-[0.99]"
          >
            {activeTab === 'signin' ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        {/* Divider line */}
        <div className="relative my-7 border-t border-gray-100"></div>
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