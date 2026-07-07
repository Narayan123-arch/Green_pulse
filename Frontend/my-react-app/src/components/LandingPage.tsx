import { useNavigate } from 'react-router-dom';
import { Recycle, MapPin, Zap, ShieldCheck, ArrowRight, Leaf, Users, BarChart3 } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <MapPin className="w-5 h-5" />,
      title: 'GPS-Powered Reporting',
      desc: 'Pinpoint waste locations automatically — no manual entry needed.',
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: 'AI Waste Detection',
      desc: 'Our AI analyses your photo and classifies the waste type instantly.',
    },
    {
      icon: <ShieldCheck className="w-5 h-5" />,
      title: 'Verified Cleanups',
      desc: 'Municipality admins review, assign, and confirm every cleanup.',
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      title: 'Earn Points & Badges',
      desc: 'Get rewarded for every verified report you submit.',
    },
  ];

  const stats = [
    { value: '12K+', label: 'Reports Filed' },
    { value: '98%', label: 'Cleanup Rate' },
    { value: '340+', label: 'Active Citizens' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#0b1a0d] text-white font-sans antialiased overflow-x-hidden">

      {/* ── Subtle grid bg ── */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(34,197,94,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34,197,94,0.04) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
        }}
      />

      {/* ── Glow orbs ── */}
      <div className="fixed top-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.12) 0%, transparent 70%)' }} />
      <div className="fixed bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.10) 0%, transparent 70%)' }} />

      {/* ━━━━━━━━━━ NAVBAR ━━━━━━━━━━ */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-16 py-5 border-b border-white/5 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#22c55e] rounded-xl flex items-center justify-center shadow-lg shadow-green-500/30">
            <Recycle className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white">
            Green<span className="text-[#22c55e]">Pulse</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/auth')}
            className="px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white transition-colors"
          >
            Sign In
          </button>
          <button
            onClick={() => navigate('/auth')}
            className="px-4 py-2 text-sm font-bold bg-[#22c55e] hover:bg-[#16a34a] text-white rounded-xl transition-all shadow-lg shadow-green-500/25 active:scale-95"
          >
            Sign Up
          </button>
        </div>
      </nav>

      {/* ━━━━━━━━━━ HERO ━━━━━━━━━━ */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-24 pb-20">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#22c55e]/30 bg-[#22c55e]/10 text-[#86efac] text-xs font-semibold mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
          Smart Waste Management for Nepal
        </div>

        <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-[1.05] max-w-3xl mb-6">
          Cleaner Cities,{' '}
          <span
            className="text-transparent bg-clip-text"
            style={{ backgroundImage: 'linear-gradient(135deg, #22c55e, #86efac)' }}
          >
            Greener Future
          </span>
        </h1>

        <p className="text-gray-400 text-lg md:text-xl max-w-xl leading-relaxed mb-10">
          Report waste, track cleanups, and earn rewards — all in one platform
          built for Nepali citizens and municipalities.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            id="get-started-btn"
            onClick={() => navigate('/auth')}
            className="group flex items-center gap-2 px-7 py-3.5 bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold text-base rounded-2xl transition-all shadow-xl shadow-green-500/30 hover:shadow-green-500/50 active:scale-95"
          >
            Get Started — It's Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            id="signin-btn"
            onClick={() => navigate('/auth')}
            className="flex items-center gap-2 px-7 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold text-base rounded-2xl transition-all active:scale-95"
          >
            Sign In
          </button>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-10 mt-16">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl font-black text-white">{s.value}</div>
              <div className="text-xs text-gray-500 font-medium mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ FEATURES ━━━━━━━━━━ */}
      <section className="relative z-10 px-6 md:px-16 py-16 max-w-5xl mx-auto">
        <h2 className="text-center text-xs font-bold text-gray-500 uppercase tracking-widest mb-10">
          Why Green Pulse?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative p-5 rounded-2xl border border-white/5 bg-white/[0.03] hover:bg-white/[0.06] hover:border-[#22c55e]/20 transition-all duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-[#22c55e]/10 text-[#22c55e] flex items-center justify-center mb-4 group-hover:bg-[#22c55e]/20 transition-colors">
                {f.icon}
              </div>
              <h3 className="text-sm font-bold text-white mb-1.5">{f.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ HOW IT WORKS ━━━━━━━━━━ */}
      <section className="relative z-10 px-6 md:px-16 py-16 max-w-3xl mx-auto text-center">
        <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-12">
          How It Works
        </h2>
        <div className="flex flex-col sm:flex-row items-start justify-center gap-6">
          {[
            { step: '01', title: 'Sign Up Free', desc: 'Create your citizen account in seconds.' },
            { step: '02', title: 'Snap & Report', desc: 'Take a photo of waste near you.' },
            { step: '03', title: 'AI Analyses', desc: 'Waste type is classified automatically.' },
            { step: '04', title: 'Cleanup Happens', desc: 'Municipality dispatches a team.' },
          ].map((item, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-black text-white"
                style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
              >
                {item.step}
              </div>
              {i < 3 && (
                <div className="hidden sm:block absolute mt-6 ml-32 w-16 h-px bg-gradient-to-r from-[#22c55e]/30 to-transparent" />
              )}
              <h3 className="text-sm font-bold text-white">{item.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ━━━━━━━━━━ BOTTOM CTA ━━━━━━━━━━ */}
      <section className="relative z-10 px-6 py-20 text-center">
        <div
          className="max-w-2xl mx-auto rounded-3xl p-10 border border-[#22c55e]/20"
          style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.08), rgba(16,185,129,0.05))' }}
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            <Leaf className="w-5 h-5 text-[#22c55e]" />
            <Users className="w-5 h-5 text-[#86efac]" />
          </div>
          <h2 className="text-3xl font-black tracking-tight mb-3">
            Join the Movement
          </h2>
          <p className="text-gray-400 text-sm mb-8 max-w-sm mx-auto">
            Thousands of citizens are already making Nepal cleaner.
            Start reporting today and earn your first badge.
          </p>
          <button
            id="join-now-btn"
            onClick={() => navigate('/auth')}
            className="group inline-flex items-center gap-2 px-8 py-3.5 bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold rounded-2xl transition-all shadow-xl shadow-green-500/30 active:scale-95"
          >
            Join Now — It's Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* ━━━━━━━━━━ FOOTER ━━━━━━━━━━ */}
      <footer className="relative z-10 border-t border-white/5 px-6 md:px-16 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Recycle className="w-4 h-4 text-[#22c55e]" strokeWidth={2.5} />
          <span className="text-sm font-bold text-gray-600">GreenPulse</span>
        </div>
        <p className="text-xs text-gray-600">© 2025 Green Pulse · Reporting waste made easy for a cleaner Nepal</p>
      </footer>

    </div>
  );
}
