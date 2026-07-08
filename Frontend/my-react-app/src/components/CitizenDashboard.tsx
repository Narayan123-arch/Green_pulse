import React, { useState } from 'react';
import { 
  LogOut, 
  Camera, 
  Upload, 
  Leaf,
  Sparkles
} from 'lucide-react';

interface CitizenDashboardProps {
  onSignOut?: () => void;
}

export function CitizenDashboard({ onSignOut }: CitizenDashboardProps) {
  const [activeTab, setActiveTab] = useState<'report' | 'my-reports'>('report');
  const [locationDetails, setLocationDetails] = useState('');

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Report submitted successfully!\nNotes: ${locationDetails || 'None'}`);
    setLocationDetails('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-gray-900 selection:bg-violet-100">
      
      {/* --- TOP HEADER NAVIGATION --- */}
      <header className="bg-white border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm shadow-gray-100/40">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-[#10B981] rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 tracking-tight leading-none mb-1">Safa City</h1>
            <span className="text-xs text-gray-400 font-medium">Citizen User</span>
          </div>
        </div>

        <button 
          onClick={onSignOut}
          className="group flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold text-gray-600 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100/50 transition-all duration-200 active:scale-95"
        >
          <LogOut className="w-4 h-4 text-gray-400 group-hover:text-red-500 transition-colors" />
          Sign Out
        </button>
      </header>

      {/* --- SUBHEADER TAB CONTROL RIBBON --- */}
      <div className="bg-white border-b border-gray-100 px-6 lg:px-16">
        <div className="max-w-2xl mx-auto flex gap-8">
          <button 
            onClick={() => setActiveTab('report')}
            className={`py-3 text-sm font-bold tracking-tight relative transition-colors ${
              activeTab === 'report' ? 'text-[#10B981]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Report Waste
            {activeTab === 'report' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#10B981] rounded-full" />}
          </button>
          <button 
            onClick={() => setActiveTab('my-reports')}
            className={`py-3 text-sm font-bold tracking-tight relative transition-colors ${
              activeTab === 'my-reports' ? 'text-[#10B981]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            My Reports
            {activeTab === 'my-reports' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#10B981] rounded-full" />}
          </button>
        </div>
      </div>

      {/* --- MAIN PAGE LAYOUT --- */}
      <main className="max-w-2xl mx-auto px-6 py-10 flex flex-col gap-6">
        
        {activeTab === 'report' ? (
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm shadow-gray-100/40">
            <h2 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2 tracking-tight">
              <Camera className="w-4 h-4 text-[#10B981]" />
              Report Waste
            </h2>

            <form onSubmit={handleSubmitReport} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Capture Box Trigger */}
                <button
                  type="button"
                  onClick={() => alert('Opening camera...')}
                  className="border-2 border-dashed border-gray-200 hover:border-[#10B981]/50 rounded-xl py-10 flex flex-col items-center justify-center gap-2.5 bg-gray-50/50 hover:bg-emerald-50/20 transition-all text-gray-500 hover:text-[#10B981]"
                >
                  <div className="w-10 h-10 bg-white shadow-sm border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
                    <Camera className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold tracking-tight text-gray-700">Take Photo</span>
                </button>

                {/* Upload Box Trigger */}
                <button
                  type="button"
                  onClick={() => alert('Opening file selection...')}
                  className="border-2 border-dashed border-gray-200 hover:border-[#10B981]/50 rounded-xl py-10 flex flex-col items-center justify-center gap-2.5 bg-gray-50/50 hover:bg-emerald-50/20 transition-all text-gray-500 hover:text-[#10B981]"
                >
                  <div className="w-10 h-10 bg-white shadow-sm border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold tracking-tight text-gray-700">Upload Photo</span>
                </button>
              </div>

              {/* Location Text Input Section */}
              <div className="space-y-1.5">
                <label htmlFor="location-details" className="text-xs font-bold text-gray-700 tracking-tight block">
                  Location Details (Optional)
                </label>
                <input
                  id="location-details"
                  type="text"
                  value={locationDetails}
                  onChange={(e) => setLocationDetails(e.target.value)}
                  placeholder="e.g., Behind the public park bench, near the blue dumpster..."
                  className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] font-medium text-gray-800 placeholder:text-gray-400 transition-all"
                />
              </div>

              {/* Submission Action Button */}
              <button
                type="submit"
                className="w-full py-3 bg-[#10B981] hover:bg-[#0ea5e9] text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#10B981]/10 active:scale-[0.99]"
              >
                <Sparkles className="w-4 h-4" />
                Submit Report
              </button>
            </form>
          </div>
        ) : (
          /* --- CLEAN EMPTY STATE FOR MY REPORTS --- */
          <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm shadow-gray-100/40">
            <div className="w-12 h-12 bg-gray-50 text-gray-400 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Leaf className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-gray-800 tracking-tight">No reports submitted yet</h3>
            <p className="text-xs text-gray-400 font-medium mt-1">Your logs and cleanup dispatches will appear here.</p>
          </div>
        )}

        {/* Explainer / Workflow Step Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm shadow-gray-100/40">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-5">How it works</h3>
          <ul className="space-y-4">
            {[
              'Take a photo of the waste location',
              'GPS location is automatically captured',
              'AI analyzes waste type',
              'Municipality schedules cleanup'
            ].map((step, index) => (
              <li key={index} className="flex items-center gap-4 text-xs font-semibold text-gray-600 tracking-tight">
                <div className="w-6 h-6 rounded-full bg-[#10B981] text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                  {index + 1}
                </div>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

      </main>
    </div>
  );
}