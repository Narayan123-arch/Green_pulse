import React from 'react';
import { Leaf, LogOut } from 'lucide-react';

interface HeaderProps {
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSignOut }) => {
  return (
    <header className="bg-white border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/25">
          <Leaf className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-base font-extrabold text-gray-900 tracking-tight leading-none">Safa City</h1>
          <span className="text-xs text-emerald-600 font-semibold">Citizen Portal</span>
        </div>
      </div>
      <button
        onClick={onSignOut}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all cursor-pointer"
      >
        <LogOut className="w-4 h-4" /> Sign Out
      </button>
    </header>
  );
};