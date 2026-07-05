import React, { useState } from 'react';
import { 
  Shield, 
  LogOut, 
  AlertCircle, 
  CheckCircle2, 
  BarChart3, 
  Settings, 
  SlidersHorizontal,
  LayoutDashboard,
  FileText,
  Users,
  Bell,
  Search,
  ArrowUpRight,
  Clock,
  Leaf
} from 'lucide-react';

type FilterType = 'All' | 'Needs Review' | 'Reviewed';
// Defined the environmental waste category types explicitly
type WasteCategory = 'All' | 'Paper' | 'Plastic' | 'Biodegradable' | 'Cardboard' | 'Metal';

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
  category: Exclude<WasteCategory, 'All'>; // Enforce waste categories
  reporter: string;
  date: string;
  status: 'Needs Review' | 'Reviewed';
  confidence: number;
}

// Updated mock data with your specific waste categories
const mockReports: ReportItem[] = [
  { id: "REP-042", title: "Discarded delivery packaging pile up", category: "Cardboard", reporter: "Siddharth S.", date: "Today, 02:40 PM", status: "Needs Review", confidence: 94 },
  { id: "REP-041", title: "Single-use bottles clogging city drainage", category: "Plastic", reporter: "Anjali K.", date: "Today, 11:15 AM", status: "Needs Review", confidence: 88 },
  { id: "REP-040", title: "Rotting organic food waste behind market", category: "Biodegradable", reporter: "Rohan M.", date: "Yesterday", status: "Reviewed", confidence: 97 },
  { id: "REP-039", title: "Scrap metal sheets dumped by roadside", category: "Metal", reporter: "Kiran P.", date: "2 days ago", status: "Needs Review", confidence: 91 },
  { id: "REP-038", title: "Shredded office documents collection", category: "Paper", reporter: "Deepa R.", date: "3 days ago", status: "Reviewed", confidence: 85 },
];

export default function AdminDashboard() {
  const [activeStatusFilter, setActiveStatusFilter] = useState<FilterType>('All');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<WasteCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSignOut = () => {
    console.log('Signing out...');
  };

  // Advanced filtration handling status, category and search queries all at once
  const filteredReports = mockReports.filter(report => {
    const matchesStatus = activeStatusFilter === 'All' || report.status === activeStatusFilter;
    const matchesCategory = activeCategoryFilter === 'All' || report.category === activeCategoryFilter;
    const matchesSearch = report.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          report.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-gray-800 flex">
      
      {/* --- SIDEBAR NAVIGATION --- */}
      <aside className="w-64 bg-white border-r border-gray-100 hidden lg:flex flex-col justify-between p-6">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3 px-2">
            <div className="bg-[#10B981] text-white p-2.5 rounded-xl shadow-sm">
              <Shield className="w-5 h-5" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-base font-bold text-gray-900 leading-tight">Green Pulse</h1>
              <span className="text-xs text-emerald-600 font-semibold tracking-wider uppercase">Admin Hub</span>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5">
            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-50 text-emerald-700 font-semibold text-sm transition-all">
              <LayoutDashboard className="w-4 h-4" />
              Overview
            </a>
            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-900 font-medium text-sm transition-all">
              <FileText className="w-4 h-4" />
              Incidents
            </a>
            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-900 font-medium text-sm transition-all">
              <Users className="w-4 h-4" />
              Citizen Registry
            </a>
            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-900 font-medium text-sm transition-all">
              <Settings className="w-4 h-4" />
              System Config
            </a>
          </nav>
        </div>

        <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center font-bold text-emerald-700 text-sm">
              SA
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-gray-800">System Admin</span>
              <span className="text-[11px] text-gray-400 font-medium">Root Access</span>
            </div>
          </div>
          <button onClick={handleSignOut} className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors" title="Sign Out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* --- MAIN DISPLAY LAYOUT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="bg-white border-b border-gray-100 px-8 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search specific waste incidents..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl relative transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-600 rounded-full"></span>
            </button>
            <div className="h-6 w-px bg-gray-200 hidden lg:block"></div>
            <button onClick={handleSignOut} className="lg:flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-red-600 transition-colors hidden">
              Sign Out
            </button>
          </div>
        </header>

        {/* Dynamic Content Body */}
        <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-6">
          
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Green Pulse Registry</h2>
            <p className="text-sm text-gray-500">Monitor and parse municipal environmental reports by waste category.</p>
          </div>

          {/* Metric Cards Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard 
              value="3" 
              label="Needs Review" 
              icon={<AlertCircle className="w-5 h-5" />} 
              iconBgColor="bg-amber-50" 
              iconColor="text-amber-600" 
            />
            <StatCard 
              value="2" 
              label="Reviewed" 
              icon={<CheckCircle2 className="w-5 h-5" />} 
              iconBgColor="bg-emerald-50" 
              iconColor="text-emerald-600" 
              trend="+18%"
            />
            <StatCard 
              value="5" 
              label="Total Discovered" 
              icon={<BarChart3 className="w-5 h-5" />} 
              iconBgColor="bg-emerald-50/50" 
              iconColor="text-emerald-700" 
            />
            <StatCard 
              value="91%" 
              label="Confidence Rating" 
              icon={<Settings className="w-5 h-5" />} 
              iconBgColor="bg-blue-50" 
              iconColor="text-blue-600" 
            />
          </section>

          {/* --- DOUBLE FILTRATION BLOCK --- */}
          <section className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex flex-col gap-4">
            {/* Row 1: Review State Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider min-w-[100px]">Review Status:</span>
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                {(['All', 'Needs Review', 'Reviewed'] as FilterType[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => setActiveStatusFilter(status)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      activeStatusFilter === status ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Your Custom Waste Categories Filters */}
            <div className="flex flex-wrap items-center gap-2 border-t border-gray-50 pt-3">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider min-w-[100px] flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 text-emerald-500" /> Waste Group:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Paper', 'Plastic', 'Biodegradable', 'Cardboard', 'Metal'] as WasteCategory[]).map((cat) => {
                  const isCatActive = activeCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setActiveCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                        isCatActive 
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-100' 
                          : 'bg-gray-50 text-gray-600 border-gray-200/60 hover:bg-gray-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* --- DATA TABULAR DISPLAY --- */}
          {filteredReports.length > 0 ? (
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold tracking-wider uppercase text-gray-400">
                      <th className="py-4 px-6">ID</th>
                      <th className="py-4 px-6">Incident Summary</th>
                      <th className="py-4 px-6">Waste Type Category</th>
                      <th className="py-4 px-6">Reporter</th>
                      <th className="py-4 px-6">Confidence</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-sm">
                    {filteredReports.map((report) => (
                      <tr key={report.id} className="hover:bg-gray-50/40 transition-colors group">
                        <td className="py-4 px-6 font-mono text-xs text-emerald-600 font-bold">{report.id}</td>
                        <td className="py-4 px-6 font-semibold text-gray-900 max-w-xs truncate">{report.title}</td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${
                            report.category === 'Biodegradable' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                            report.category === 'Plastic' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                            report.category === 'Metal' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                            report.category === 'Cardboard' ? 'bg-amber-50 text-amber-800 border-amber-100' :
                            'bg-gray-100 text-gray-700 border-gray-200'
                          }`}>
                            {report.category}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-gray-500 font-medium">
                          <div className="flex flex-col">
                            <span>{report.reporter}</span>
                            <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" /> {report.date}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-gray-700">{report.confidence}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            report.status === 'Needs Review' 
                              ? 'bg-amber-50/60 border-amber-200 text-amber-700' 
                              : 'bg-emerald-50/60 border-emerald-200 text-emerald-700'
                          }`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button className="text-xs font-bold text-emerald-700 hover:text-white hover:bg-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg transition-all inline-flex items-center gap-1">
                            Inspect <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <section className="bg-white border border-gray-100 rounded-3xl p-16 shadow-sm flex flex-col items-center justify-center min-h-[350px] text-center">
              <div className="bg-gray-50 text-gray-400 p-4 rounded-2xl mb-4">
                <SlidersHorizontal className="w-7 h-7" />
              </div>
              <h3 className="text-gray-900 font-bold text-lg mb-1">No categorized results</h3>
              <p className="text-gray-400 font-medium text-sm max-w-sm">
                No items match your active filters or searches for this specific waste group.
              </p>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}