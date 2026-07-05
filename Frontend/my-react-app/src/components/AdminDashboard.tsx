import React, { useState } from 'react';
import { 
  Shield, 
  LogOut, 
  AlertCircle, 
  CheckCircle2, 
  BarChart3, 
  Settings, 
  LayoutDashboard,
  FileText, // Safely handles logs and the Paper category view
  Users,
  Bell,
  Search,
  ArrowUpRight,
  Clock,
  Leaf,
  Flame,
  Package,
  Wrench
} from 'lucide-react';

type ReviewFilterType = 'All' | 'Needs Review' | 'Reviewed';
type DashboardView = 'Overview' | 'Paper' | 'Plastic' | 'Biodegradable' | 'Cardboard' | 'Metal' | 'Incidents' | 'Citizens';

interface StatCardProps {
  value: string | number;
  label: string;
  icon: React.ReactNode;
  iconBgColor: string;
  iconColor: string;
  trend?: string;
}

const StatCard = ({ value, label, icon, iconBgColor, iconColor, trend }: StatCardProps) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-start flex-1 min-w-[240px] transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-emerald-100 group">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-400 tracking-wider uppercase">{label}</span>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-gray-900 tracking-tight">{value}</span>
          {trend && <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">{trend}</span>}
        </div>
      </div>
      <div className={`p-3 rounded-xl ${iconBgColor} ${iconColor} flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-sm`}>
        {icon}
      </div>
    </div>
  );
};

interface ReportItem {
  id: string;
  title: string;
  category: 'Paper' | 'Plastic' | 'Biodegradable' | 'Cardboard' | 'Metal';
  reporter: string;
  date: string;
  status: 'Needs Review' | 'Reviewed';
  confidence: number;
}

const mockReports: ReportItem[] = [
  { id: "REP-042", title: "Discarded delivery packaging pile up", category: "Cardboard", reporter: "Siddharth S.", date: "Today, 02:40 PM", status: "Needs Review", confidence: 94 },
  { id: "REP-041", title: "Single-use bottles clogging city drainage", category: "Plastic", reporter: "Anjali K.", date: "Today, 11:15 AM", status: "Needs Review", confidence: 88 },
  { id: "REP-040", title: "Rotting organic food waste behind market", category: "Biodegradable", reporter: "Rohan M.", date: "Yesterday", status: "Reviewed", confidence: 97 },
  { id: "REP-039", title: "Scrap metal sheets dumped by roadside", category: "Metal", reporter: "Kiran P.", date: "2 days ago", status: "Needs Review", confidence: 91 },
  { id: "REP-038", title: "Shredded office documents collection", category: "Paper", reporter: "Deepa R.", date: "3 days ago", status: "Reviewed", confidence: 85 },
];

export default function AdminDashboard() {
  const [currentView, setCurrentView] = useState<DashboardView>('Overview');
  const [activeStatusFilter, setActiveStatusFilter] = useState<ReviewFilterType>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSignOut = () => {
    console.log('Signing out...');
  };

  // 1. Filter reports based on the selected Sidebar Category View
  const viewReports = mockReports.filter(report => {
    if (currentView === 'Overview' || currentView === 'Incidents') return true;
    return report.category === currentView;
  });

  // 2. Further filter based on Top Review Status pills and search bar string queries
  const finalFilteredReports = viewReports.filter(report => {
    const matchesStatus = activeStatusFilter === 'All' || report.status === activeStatusFilter;
    const matchesSearch = report.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          report.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Dynamic metrics computations scoped to the active dashboard route
  const needsReviewCount = viewReports.filter(r => r.status === 'Needs Review').length;
  const reviewedCount = viewReports.filter(r => r.status === 'Reviewed').length;
  const averageConfidence = viewReports.length 
    ? Math.round(viewReports.reduce((acc, r) => acc + r.confidence, 0) / viewReports.length) 
    : 0;

  // Sidebar navigation alignment with corrected valid Lucide icons
  const categoriesList: { name: DashboardView; icon: React.ReactNode }[] = [
    { name: 'Paper', icon: <FileText className="w-4 h-4" /> },
    { name: 'Plastic', icon: <Flame className="w-4 h-4" /> },
    { name: 'Biodegradable', icon: <Leaf className="w-4 h-4" /> },
    { name: 'Cardboard', icon: <Package className="w-4 h-4" /> },
    { name: 'Metal', icon: <Wrench className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-gray-800 flex">
      
      {/* --- SIDEBAR PANEL --- */}
      <aside className="w-66 bg-white border-r border-gray-100 hidden lg:flex flex-col justify-between p-6">
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2">
            <div className="bg-[#10B981] text-white p-2.5 rounded-xl shadow-sm">
              <Shield className="w-5 h-5" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-base font-bold text-gray-900 leading-tight">Green Pulse</h1>
              <span className="text-[11px] text-emerald-600 font-bold tracking-wider uppercase">Admin Hub</span>
            </div>
          </div>

          {/* Navigation Links Mapping */}
          <nav className="flex flex-col gap-1">
            <button 
              onClick={() => setCurrentView('Overview')}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentView === 'Overview' ? 'bg-[#E6F9F3] text-[#00875A]' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Overview
            </button>

            {/* Sub-Dashboards Links */}
            <div className="mt-3 mb-1 px-4 text-[10px] font-bold tracking-wider uppercase text-gray-400">
              Waste Category Views
            </div>
            <div className="flex flex-col gap-0.5 border-l-2 border-gray-100 ml-3 pl-2">
              {categoriesList.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => setCurrentView(cat.name)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    currentView === cat.name 
                      ? 'bg-emerald-50 text-emerald-700 font-bold' 
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {cat.icon}
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="h-px bg-gray-100 my-2"></div>

            <button 
              onClick={() => setCurrentView('Incidents')}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentView === 'Incidents' ? 'bg-[#E6F9F3] text-[#00875A]' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              Incidents
            </button>
            <button 
              onClick={() => setCurrentView('Citizens')}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentView === 'Citizens' ? 'bg-[#E6F9F3] text-[#00875A]' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Users className="w-4 h-4" />
              Citizen Registry
            </button>
          </nav>
        </div>

        {/* User Workspace Info Footer */}
        <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center font-bold text-emerald-700 text-xs">
              SA
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-gray-800">System Admin</span>
              <span className="text-[10px] text-gray-400">Root Access</span>
            </div>
          </div>
          <button onClick={handleSignOut} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* --- DASHBOARD DISPLAY SYSTEM --- */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header Search Actions */}
        <header className="bg-white border-b border-gray-100 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder={`Search inside ${currentView}...`} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-emerald-600 rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Content Body layout container */}
        <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-6">
          
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight">{currentView} Dashboard</h2>
              {currentView !== 'Overview' && currentView !== 'Incidents' && currentView !== 'Citizens' && (
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-100">
                  Isolated Channel View
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">Live summary analytics for context-specific metrics.</p>
          </div>

          {/* Metric Cards Grid Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard 
              value={needsReviewCount} 
              label="Needs Review" 
              icon={<AlertCircle className="w-5 h-5" />} 
              iconBgColor="bg-amber-50" 
              iconColor="text-amber-600" 
            />
            <StatCard 
              value={reviewedCount} 
              label="Reviewed" 
              icon={<CheckCircle2 className="w-5 h-5" />} 
              iconBgColor="bg-emerald-50" 
              iconColor="text-emerald-600" 
            />
            <StatCard 
              value={viewReports.length} 
              label="Total Discovered" 
              icon={<BarChart3 className="w-5 h-5" />} 
              iconBgColor="bg-gray-50" 
              iconColor="text-gray-600" 
            />
            <StatCard 
              value={`${averageConfidence}%`} 
              label="Avg Confidence" 
              icon={<Settings className="w-5 h-5" />} 
              iconBgColor="bg-blue-50" 
              iconColor="text-blue-600" 
            />
          </section>

          {/* Filter Status controls header panel */}
          <section className="flex items-center justify-between border-b border-gray-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status Filter:</span>
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                {(['All', 'Needs Review', 'Reviewed'] as ReviewFilterType[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => setActiveStatusFilter(status)}
                    className={`px-3.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      activeStatusFilter === status ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Table display conditional switch layout logic */}
          {finalFilteredReports.length > 0 ? (
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold tracking-wider uppercase text-gray-400">
                    <th className="py-4 px-6">ID</th>
                    <th className="py-4 px-6">Incident Summary</th>
                    <th className="py-4 px-6">Category</th>
                    <th className="py-4 px-6">Reporter</th>
                    <th className="py-4 px-6">Confidence</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {finalFilteredReports.map((report) => (
                    <tr key={report.id} className="hover:bg-gray-50/40 transition-colors">
                      <td className="py-4 px-6 font-mono text-xs text-emerald-600 font-bold">{report.id}</td>
                      <td className="py-4 px-6 font-semibold text-gray-900">{report.title}</td>
                      <td className="py-4 px-6">
                        <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-gray-50 border border-gray-200 text-gray-600">
                          {report.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-gray-500 font-medium">{report.reporter}</td>
                      <td className="py-4 px-6 font-bold text-xs text-gray-700">{report.confidence}%</td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          report.status === 'Needs Review' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        }`}>
                          {report.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-600 hover:text-white transition-all inline-flex items-center gap-1">
                          Inspect <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <section className="bg-white border border-gray-100 rounded-3xl p-16 text-center shadow-sm">
              <h3 className="text-gray-900 font-bold text-lg mb-1">Dashboard section empty</h3>
              <p className="text-gray-400 font-medium text-sm">No recorded waste reports match this unique matrix criteria setup.</p>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}