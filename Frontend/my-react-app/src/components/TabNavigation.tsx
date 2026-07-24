import React from 'react';
import type { TabType } from '../types/citizen';

interface TabNavigationProps {
  activeTab: TabType;
  reportsCount: number;
  onTabChange: (tab: TabType) => void;
}

export const TabNavigation: React.FC<TabNavigationProps> = ({ activeTab, reportsCount, onTabChange }) => {
  const tabs: [TabType, string][] = [
    ['report', 'Report Waste'],
    ['my-reports', `My Reports (${reportsCount})`],
  ];

  return (
    <div className="bg-white border-b border-gray-100 px-6 lg:px-16">
      <div className="max-w-3xl mx-auto flex gap-8">
        {tabs.map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => onTabChange(tab)}
            className={`py-3.5 text-sm font-bold tracking-tight relative transition-colors cursor-pointer ${
              activeTab === tab ? 'text-emerald-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {label}
            {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full" />}
          </button>
        ))}
      </div>
    </div>
  );
};