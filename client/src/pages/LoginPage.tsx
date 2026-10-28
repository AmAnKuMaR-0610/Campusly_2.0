import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, KeyRound, MapPin } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.toLowerCase().endsWith('@bmsce.ac.in')) {
      setError('Please use your official college email (@bmsce.ac.in)');
      return;
    }

    navigate('/');
  };

  const handleDemoFill = () => {
    setEmail('rahul.cs22@bmsce.ac.in');
    setPassword('bmsce123');
    navigate('/');
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-canvas text-ink font-sans selection:bg-[#C34A2C] selection:text-white">
      
      {/* 60% Left Section: Full Comic Artwork Panel */}
      <div className="md:w-[58%] lg:w-[62%] relative min-h-[380px] md:min-h-screen bg-zinc-950 border-b-brutal md:border-b-0 md:border-r-brutal border-ink overflow-hidden flex flex-col justify-between p-6 md:p-10">
        
        {/* Full-bleed illustration */}
        <img
          src="/campus.png"
          alt="BMSCE Academic Block"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Top Comic Panel Tags */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 bg-ink/90 text-white border-brutal border-white/20 rounded-brutal-sm px-3.5 py-1.5 text-[11px] font-mono font-bold tracking-wider backdrop-blur-md shadow-brutal-sm">
            <span>🏛</span> BMS COLLEGE OF ENGINEERING // BENGALURU
          </div>
          <span className="hidden sm:inline-block bg-white/95 border-brutal border-ink rounded-brutal-sm px-2.5 py-1 text-[10px] font-mono font-black tracking-wider">
            ESTD. 1946
          </span>
        </div>

        {/* Bottom Architectural Info Badges (Both matched in uniform brutalist containers) */}
        <div className="relative z-10 hidden sm:flex items-center justify-between font-mono text-[11px] font-bold">
          {/* Location & Coordinates Box */}
          <div className="inline-flex items-center gap-2 bg-ink/90 text-white border-brutal border-white/20 rounded-brutal-sm px-3 py-1.5 shadow-brutal-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#C34A2C] border border-white"></span>
            <span>PJ Block, BMSCE, Bull Temple Road [12.9416° N, 77.5659° E]</span>
          </div>

          {/* Autonomous Status Box (Styled identically to the top BMSCE box) */}
          <div className="inline-flex items-center gap-1.5 bg-ink/90 text-white border-brutal border-white/20 rounded-brutal-sm px-3 py-1.5 shadow-brutal-sm backdrop-blur-md tracking-wider text-[10px]">
            <span>⚡</span> AUTONOMOUS CAMPUS
          </div>
        </div>
      </div>

      {/* 40% Right Section: Clean Neo-Brutalist Terminal */}
      <div className="md:w-[42%] lg:w-[38%] flex flex-col justify-between p-6 sm:p-8 lg:p-12 bg-canvas relative overflow-y-auto">
        
        {/* Drafting Dot Grid Texture */}
        <div 
          className="absolute inset-0 opacity-[0.16] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#121212 1.3px, transparent 1.3px)',
            backgroundSize: '18px 18px'
          }}
        ></div>

        {/* Top Header & Branding */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between border-b-brutal border-ink pb-3">
            <div className="flex items-center gap-2">
              <span className="font-sans text-2xl font-black tracking-tight text-ink">
                CAMPUSLY
              </span>
              <span className="text-[10px] font-mono font-black px-2 py-0.5 border-brutal border-ink rounded-brutal-sm bg-[#C34A2C] text-white shadow-brutal-sm">
                v1.0
              </span>
            </div>
            <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
              SYS // ACTIVE
            </span>
          </div>

          <div className="space-y-1.5 pt-1">
            <h1 className="text-2xl lg:text-[28px] font-black tracking-tight text-ink leading-tight">
              All BMSCE events, clubs & credits in one place.
            </h1>
            <p className="text-xs font-mono text-zinc-600 leading-relaxed">
              Automated clash detection, verified AICTE activity ledgers, and team squad matchmaker.
            </p>
          </div>
        </div>

        {/* Student Workspace Card */}
        <div className="relative z-10 my-6 bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal-lg p-6 sm:p-7">
          
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-zinc-200">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
              <KeyRound size={13} className="text-[#C34A2C]" /> Student Workspace
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-brutal-sm bg-emerald-50 text-emerald-800 border border-emerald-400 font-bold">
              ● Portal Online
            </span>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border-brutal border-red-500 rounded-brutal-sm text-xs font-mono text-red-900 font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1 text-ink">
                Institutional Email
              </label>
              <input
                type="email"
                required
                placeholder="rahul.cs22@bmsce.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-3 bg-white focus:outline-none focus:shadow-brutal-sm transition-all"
              />
              <span className="block text-[10px] font-mono text-zinc-500 mt-1 flex items-center gap-1">
                <ShieldCheck size={11} className="text-emerald-600" /> Must end with @bmsce.ac.in
              </span>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-ink">
                  Password
                </label>
                <a href="#" className="text-[11px] font-mono text-zinc-500 hover:text-ink hover:underline">
                  Forgot?
                </a>
              </div>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-3 bg-white focus:outline-none focus:shadow-brutal-sm transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#C34A2C] text-white font-mono text-xs font-bold py-3 rounded-brutal border-brutal border-ink shadow-brutal flex items-center justify-center gap-2 hover:bg-[#AA3D22] transition-all active:translate-x-0.5 active:translate-y-0.5 mt-2"
            >
              Sign In to Workspace <ArrowRight size={14} />
            </button>
          </form>

          {/* 1-Click Demo Fill */}
          <div className="mt-5 pt-4 border-t border-zinc-200">
            <button
              type="button"
              onClick={handleDemoFill}
              className="w-full bg-canvas text-ink font-mono text-xs font-bold py-2.5 px-3 rounded-brutal-sm border-brutal border-ink shadow-brutal-sm hover:bg-white flex items-center justify-between transition-all active:translate-x-0.5 active:translate-y-0.5"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#C34A2C]" />
                <span>Demo Student Access</span>
              </span>
              <span className="text-[10px] font-bold bg-[#C34A2C]/10 text-[#C34A2C] px-1.5 py-0.5 rounded border border-[#C34A2C]/30">
                1-Click &rarr;
              </span>
            </button>
          </div>
        </div>

        {/* Footer Meta */}
        <div className="relative z-10 text-center border-t border-zinc-300 pt-3">
          <p className="text-[10px] font-mono text-zinc-500 font-medium">
            Autonomous Student Affairs & Clubs Directorate • BMSCE 2026
          </p>
        </div>

      </div>
    </div>
  );
}