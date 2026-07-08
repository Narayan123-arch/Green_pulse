import { useNavigate } from 'react-router-dom';
import { MapPin, Zap, ShieldCheck, ArrowRight, Leaf, Users, BarChart3 } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <MapPin className="w-5 h-5" />,
      title: 'GPS-Powered Reporting',
      desc: 'Pinpoint waste locations automatically — no manual entry needed.',
      className: 'md:col-span-2'
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: 'AI Waste Detection',
      desc: 'Instant image analysis and classification.',
      className: 'md:col-span-2'
    },
    {
      icon: <ShieldCheck className="w-5 h-5" />,
      title: 'Verified Cleanups',
      desc: 'Municipality admins review, assign, and confirm every single cleanup.',
      className: 'md:col-span-1'
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      title: 'Earn Points & Badges',
      desc: 'Get rewarded for every verified report you submit.',
      className: 'md:col-span-3'
    },
  ];

  const stats = [
    { value: '12K+', label: 'Reports Filed' },
    { value: '98%', label: 'Cleanup Rate' },
    { value: '340+', label: 'Active Citizens' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#030712] text-slate-100 font-sans antialiased overflow-x-hidden selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* ── BACKGROUND LAYER ── */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.08),transparent_50%),radial-gradient(ellipse_at_bottom,rgba(4,120,87,0.05),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* ━━━━━━━━━━ NAVBAR ━━━━━━━━━━ */}
      <nav className="sticky top-0 z-50 max-w-7xl mx-auto px-6 h-20 flex items-center justify-between border-b border-slate-800/60 backdrop-blur-md bg-[#030712]/80">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <MapPin className="w-5 h-5 text-slate-950" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            Safa<span className="text-emerald-400">City</span>
          </span>
        </div>

        <div>
          <button
            onClick={() => navigate('/auth')}
            className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700/60 rounded-xl shadow-md shadow-black/40 transition-all duration-200 hover:from-emerald-500 hover:to-emerald-600 hover:text-slate-950 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* ━━━━━━━━━━ HERO ━━━━━━━━━━ */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pt-24 pb-28 flex flex-col items-center justify-center text-center">
        {/* Animated Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-xs font-medium mb-8 backdrop-blur-sm shadow-inner">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Smart Waste Management for Nepal
        </div>

        <h1 className="text-5xl md:text-8xl font-extrabold tracking-tight leading-[1.05] mb-8 max-w-4xl bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
          Cleaner Cities.<br />
          <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
            Greener Future.
          </span>
        </h1>

        <p className="text-slate-400 text-lg md:text-xl max-w-2xl leading-relaxed mb-12 font-medium">
          Report waste points instantly, track local municipality cleanups, and get rewarded for making Nepal cleaner.
        </p>

        {/* CTA Actions */}
        <div className="w-full sm:w-auto">
          <button
            id="get-started-btn"
            onClick={() => navigate('/auth')}
            className="group w-full sm:w-auto flex items-center justify-center gap-2 px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-base rounded-2xl transition-all shadow-xl shadow-emerald-500/20 active:scale-97"
          >
            Sign In to Report
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Minimalist Grid Stats */}
        <div className="grid grid-cols-3 gap-8 md:gap-24 mt-24 border border-slate-800/80 bg-slate-900/20 backdrop-blur-sm p-6 md:p-8 rounded-2xl w-full max-w-3xl">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl md:text-4xl font-extrabold text-white bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent">{s.value}</div>
              <div className="text-xs md:text-sm font-medium text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ BENTO FEATURES ━━━━━━━━━━ */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Core Ecosystem</h2>
          <p className="text-3xl font-bold tracking-tight text-white">Engineered for real impact</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className={`group relative p-6 rounded-2xl border border-slate-800 bg-slate-900/30 hover:bg-slate-900/60 transition-all duration-300 overflow-hidden flex flex-col justify-between min-h-[180px] ${f.className}`}
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity text-white">
                {f.icon}
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 border border-emerald-500/10">
                {f.icon}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-200 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed max-w-md">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ PROCESS / HOW IT WORKS ━━━━━━━━━━ */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Workflow</h2>
          <p className="text-3xl font-bold tracking-tight text-white">Reporting to resolution in 4 steps</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'Sign In Account', desc: 'Access your citizen portal instantly.' },
            { step: '02', title: 'Snap & Report', desc: 'Take a photo of waste near you.' },
            { step: '03', title: 'AI Analysis', desc: 'Waste type is classified automatically.' },
            { step: '04', title: 'Cleanup Done', desc: 'Municipality dispatches an alert team.' },
          ].map((item, i) => (
            <div key={i} className="relative flex flex-col p-6 rounded-2xl border border-slate-800/40 bg-slate-900/10 backdrop-blur-sm">
              <div className="text-3xl font-black text-emerald-500/20 mb-4 font-mono">{item.step}</div>
              <h3 className="text-base font-bold text-slate-200 mb-1">{item.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ BOTTOM CTA ━━━━━━━━━━ */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 py-16">
        <div className="relative rounded-3xl p-8 md:p-12 border border-emerald-500/20 bg-gradient-to-br from-emerald-950/20 to-slate-950 overflow-hidden text-center backdrop-blur-md">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />
          
          <div className="flex items-center justify-center gap-3 mb-6">
            <Leaf className="w-6 h-6 text-emerald-400" />
            <Users className="w-6 h-6 text-teal-400" />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-4">
            Join the Clean Movement
          </h2>
          <p className="text-slate-400 text-sm md:text-base mb-8 max-w-md mx-auto leading-relaxed">
            Thousands of citizens are mapping trash points and renewing community environments. Start making your impact today.
          </p>
          <button
            id="join-now-btn"
            onClick={() => navigate('/auth')}
            className="group inline-flex items-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition-all shadow-xl shadow-emerald-500/10 active:scale-95"
          >
            Sign In to Begin
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* ━━━━━━━━━━ FOOTER ━━━━━━━━━━ */}
      <footer className="relative z-10 max-w-7xl mx-auto px-6 py-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-semibold text-slate-400 tracking-tight">SafaCity</span>
        </div>
        <p className="text-xs text-slate-600">
          &copy; {new Date().getFullYear()} Safa City. Empowering local communities across Nepal.
        </p>
      </footer>
    </div>
  );
}