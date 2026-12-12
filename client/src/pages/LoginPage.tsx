import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { ALLOWED_BRANCHES, validateUsnAndBranch } from '../utils/profileValidation';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Sign-up fields
  const [name, setName] = useState('');
  const [usn, setUsn] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('5');
  const [gradYear, setGradYear] = useState('2026');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      navigate(user.role === 'PROCTOR' ? '/dashboard/proctor' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim().toLowerCase().endsWith('@bmsce.ac.in')) {
      setError('Please use your official college email (@bmsce.ac.in)');
      return;
    }
    setSubmitting(true);
    try {
      const signedUser = await login(email.trim(), password);
      showToast(`Welcome back, ${signedUser.name}`, 'success');
      navigate(signedUser.role === 'PROCTOR' ? '/dashboard/proctor' : '/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const usnBranchError = mode === 'register' ? validateUsnAndBranch(usn || null, branch || null) : null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim().toLowerCase().endsWith('@bmsce.ac.in')) {
      setError('Please use your official college email (@bmsce.ac.in)');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    const validationErr = validateUsnAndBranch(usn || null, branch || null);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        usn: usn.trim() ? usn.trim().toUpperCase() : undefined,
        branch: branch.trim() || undefined,
        semester: semester ? Number(semester) : undefined,
        gradYear: gradYear ? Number(gradYear) : undefined,
      });
      showToast(`Account created! Welcome to Campusly, ${created.name}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F7F6F2] text-[#2b2622] font-sans selection:bg-[#C34A2C] selection:text-white">
      {/* Left Artwork Panel */}
      <div className="md:w-[58%] lg:w-[62%] relative min-h-[280px] md:min-h-screen bg-zinc-950 border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-[#2b2622] overflow-hidden flex flex-col justify-between p-6 md:p-10">
        <img
          src="/campus.png"
          alt="BMSCE Academic Block"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-[6px] px-3.5 py-1.5 text-[11px] font-mono font-bold tracking-wider backdrop-blur-md shadow-[2px_2px_0px_rgba(0,0,0,0.4)]">
            <span>🏛</span> BMS COLLEGE OF ENGINEERING // BENGALURU
          </div>
          <span className="hidden sm:inline-block bg-white/95 border-[1.5px] border-[#2b2622] rounded-[6px] px-2.5 py-1 text-[10px] font-mono font-black tracking-wider text-[#2b2622]">
            ESTD. 1946
          </span>
        </div>

        <div className="relative z-10 hidden sm:flex items-center justify-between font-mono text-[11px] font-bold">
          <div className="inline-flex items-center gap-2 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-[6px] px-3 py-1.5 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#C34A2C] border border-white"></span>
            <span>PJ Block, BMSCE, Bull Temple Road [12.9416° N, 77.5659° E]</span>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-[6px] px-3 py-1.5 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] backdrop-blur-md tracking-wider text-[10px]">
            <span>⚡</span> AUTONOMOUS CAMPUS
          </div>
        </div>
      </div>

      {/* Right Unified Auth Terminal */}
      <div className="md:w-[42%] lg:w-[38%] flex flex-col justify-between p-6 sm:p-8 lg:p-10 bg-[#F7F6F2] relative overflow-y-auto">
        <div
          className="absolute inset-0 opacity-[0.16] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#2b2622 1.3px, transparent 1.3px)',
            backgroundSize: '18px 18px',
          }}
        />

        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between border-b-[1.5px] border-[#2b2622] pb-3">
            <div className="flex items-center gap-2">
              <span className="font-sans text-2xl font-black tracking-tight text-[#2b2622]">
                CAMPUSLY
              </span>
              <span className="text-[10px] font-mono font-black px-2 py-0.5 border-[1.5px] border-[#2b2622] rounded-[4px] bg-[#C34A2C] text-white shadow-[1.5px_1.5px_0px_#2b2622]">
                v1.0
              </span>
            </div>
            <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
              SYS // ACTIVE
            </span>
          </div>

          <div className="space-y-1 pt-1">
            <h1 className="text-2xl lg:text-[26px] font-black tracking-tight text-[#2b2622] leading-tight">
              All BMSCE events, clubs &amp; credits in one place.
            </h1>
            <p className="text-xs font-mono text-zinc-600 leading-relaxed">
              Sign in with your BMSCE email. Your workspace adapts automatically to your institutional role.
            </p>
          </div>
        </div>

        <div className="relative z-10 my-5 bg-white border-[1.5px] border-[#2b2622] rounded-[6px] shadow-[4px_4px_0px_#2b2622] p-5 sm:p-6">
          {/* Sign In / Sign Up Switcher */}
          <div className="flex border-[1.5px] border-[#2b2622] rounded-[6px] overflow-hidden mb-5 font-mono text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'login'
                  ? 'bg-[#2b2622] text-white'
                  : 'bg-[#F7F6F2] text-[#2b2622] hover:bg-zinc-200/70'
              }`}
            >
              <KeyRound size={13} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors border-l-[1.5px] border-[#2b2622] ${
                mode === 'register'
                  ? 'bg-[#2b2622] text-white'
                  : 'bg-[#F7F6F2] text-[#2b2622] hover:bg-zinc-200/70'
              }`}
            >
              <UserPlus size={13} /> Student Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border-[1.5px] border-red-500 rounded-[6px] text-xs font-mono text-red-900 font-bold">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1 text-[#2b2622]">
                  Institutional Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@bmsce.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-3 bg-white text-[#2b2622] placeholder:text-zinc-400 focus:outline-none focus:shadow-[2px_2px_0px_#2b2622] transition-all"
                />
                <span className="text-[10px] font-mono text-zinc-500 mt-1 flex items-center gap-1">
                  <ShieldCheck size={11} className="text-emerald-600" /> Official @bmsce.ac.in email required
                </span>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1 text-[#2b2622]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-3 bg-white text-[#2b2622] placeholder:text-zinc-400 focus:outline-none focus:shadow-[2px_2px_0px_#2b2622] transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full disabled:opacity-60 bg-[#C34A2C] text-white font-mono text-xs font-bold py-3 rounded-[6px] border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center gap-2 hover:bg-[#AA3D22] transition-all active:translate-x-0.5 active:translate-y-0.5"
              >
                {submitting ? 'Signing in…' : 'Sign In to Campusly'} <ArrowRight size={14} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g., Priya Nair"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2.5 bg-white text-[#2b2622] placeholder:text-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1">
                  BMSCE Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@bmsce.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2.5 bg-white text-[#2b2622] placeholder:text-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider mb-1">
                  Password * (8+ chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2.5 bg-white text-[#2b2622] placeholder:text-zinc-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-mono font-bold mb-1">USN</label>
                  <input
                    type="text"
                    placeholder="1BM23CS099"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    className={`w-full text-xs font-mono border-[1.5px] rounded-[6px] p-2 bg-white text-[#2b2622] placeholder:text-zinc-400 uppercase ${
                      usnBranchError ? 'border-red-500' : 'border-[#2b2622]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono font-bold mb-1">Branch</label>
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2 bg-white text-[#2b2622] placeholder:text-zinc-400"
                  >
                    {ALLOWED_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b === 'AIML' ? 'AI & ML (AIML)' : b}
                      </option>
                    ))}
                  </select>
                </div>
                {usnBranchError && (
                  <div className="col-span-2 text-[11px] font-mono text-red-700 font-bold">
                    {usnBranchError}
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-mono font-bold mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2 bg-white text-[#2b2622] placeholder:text-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono font-bold mb-1">Grad Year</label>
                  <input
                    type="number"
                    min={2024}
                    max={2035}
                    value={gradYear}
                    onChange={(e) => setGradYear(e.target.value)}
                    className="w-full text-xs font-mono border-[1.5px] border-[#2b2622] rounded-[6px] p-2 bg-white text-[#2b2622] placeholder:text-zinc-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full disabled:opacity-60 bg-[#C34A2C] text-white font-mono text-xs font-bold py-3 rounded-[6px] border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center gap-2 hover:bg-[#AA3D22] transition-all"
              >
                {submitting ? 'Creating Account…' : 'Create Student Account'} <ArrowRight size={14} />
              </button>
            </form>
          )}
        </div>

        <div className="relative z-10 text-center border-t border-zinc-300 pt-3">
          <p className="text-[10px] font-mono text-zinc-500 font-medium">
            Autonomous Student Affairs &amp; Clubs Directorate • BMSCE 2026
          </p>
        </div>
      </div>
    </div>
  );
}
