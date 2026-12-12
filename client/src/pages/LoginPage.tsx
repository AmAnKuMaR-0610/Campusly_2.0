import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, ShieldCheck, KeyRound, UserPlus, Eye, EyeOff, Landmark, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { ALLOWED_BRANCHES, validateUsnAndBranch } from '../utils/profileValidation';

function PasswordField({ creating, value, onChange }: {
  creating: boolean;
  value: string;
  onChange: (password: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const id = creating ? 'loginpage-password-8-chars' : 'loginpage-password';
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold mb-1.5">
        {creating ? 'Password * (8+ characters)' : 'Password'}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={creating ? 'new-password' : 'current-password'}
          required
          minLength={creating ? 8 : undefined}
          placeholder={creating ? 'At least 8 characters' : 'Enter your password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-3 pr-12 bg-white text-[#2b2622] placeholder:text-zinc-600 focus:shadow-[2px_2px_0px_#2b2622]"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-controls={id}
          onClick={() => setVisible((shown) => !shown)}
          className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-[#F7F6F2]"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Sign-up fields
  const [name, setName] = useState('');
  const [usn, setUsn] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('5');
  const [gradYear, setGradYear] = useState(String(new Date().getFullYear() + 1));

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const destination = typeof from === 'string' && from.startsWith('/dashboard') ? from : null;
  const { user, login, register } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      navigate(destination ?? (user.role === 'PROCTOR' ? '/dashboard/proctor' : '/dashboard'), { replace: true });
    }
  }, [user, navigate, destination]);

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
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F7F6F2] text-[#2b2622] font-sans selection:bg-[#a6351b] selection:text-white">
      {/* Left Artwork Panel */}
      <div className="md:w-1/2 lg:w-[60%] relative min-h-[152px] md:min-h-screen bg-zinc-950 border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-[#2b2622] overflow-hidden flex flex-col justify-between p-6 md:p-10">
        <img
          src="/campus.webp"
          alt="BMSCE Academic Block"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-wide backdrop-blur-md shadow-[2px_2px_0px_rgba(0,0,0,0.4)]">
            <Landmark size={15} aria-hidden="true" /> BMS COLLEGE OF ENGINEERING // BENGALURU
          </div>
          <span className="hidden sm:inline-block bg-white/95 border-[1.5px] border-[#2b2622] rounded-xl px-2.5 py-1 text-xs font-extrabold tracking-wide text-[#2b2622]">
            ESTD. 1946
          </span>
        </div>

        <div className="relative z-10 hidden sm:flex items-center justify-between text-xs font-bold">
          <div className="inline-flex items-center gap-2 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-xl px-3 py-1.5 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#a6351b] border border-white"></span>
            <span>PJ Block, BMSCE, Bull Temple Road [12.9416° N, 77.5659° E]</span>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#2b2622]/90 text-white border-[1.5px] border-white/20 rounded-xl px-3 py-1.5 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] backdrop-blur-md tracking-wide text-xs">
            <Zap size={14} aria-hidden="true" /> AUTONOMOUS CAMPUS
          </div>
        </div>
      </div>

      {/* Right Unified Auth Terminal */}
      <div className="md:w-1/2 lg:w-[40%] flex flex-col justify-center gap-6 p-5 sm:p-8 lg:p-10 bg-[#F7F6F2] relative overflow-y-auto">
        <div
          className="absolute inset-0 opacity-[0.045] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#2b2622 1.3px, transparent 1.3px)',
            backgroundSize: '18px 18px',
          }}
        />

        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between border-b-[1.5px] border-[#2b2622] pb-3">
            <div className="flex items-center gap-2">
              <img src="/favicon.svg" alt="" width="36" height="36" />
              <span className="font-sans text-2xl font-extrabold tracking-tight text-[#2b2622]">
                Campusly
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 border-[1.5px] border-[#2b2622] rounded-[4px] bg-[#a6351b] text-white shadow-[1.5px_1.5px_0px_#2b2622]">
                2.0
              </span>
            </div>
            <span className="text-xs font-bold text-zinc-700 uppercase tracking-wide">
              BMSCE
            </span>
          </div>

          <div className="space-y-1 pt-1">
            <h1 className="font-sans text-balance text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#2b2622] leading-tight">
              All BMSCE events, clubs &amp; credits in one place.
            </h1>
            <p className="text-sm font-sans text-zinc-600 leading-relaxed">
              Sign in with your BMSCE email. Your workspace adapts automatically to your institutional role.
            </p>
          </div>
        </div>

        <div className="relative z-10 bg-white border-[1.5px] border-[#2b2622] rounded-xl shadow-[4px_4px_0px_#2b2622] p-5 sm:p-6">
          {/* Sign In / Sign Up Switcher */}
          <div className="flex border-[1.5px] border-[#2b2622] rounded-xl overflow-hidden mb-5 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                if (mode !== 'login') setPassword('');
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
                if (mode !== 'register') setPassword('');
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
            <div role="alert" className="mb-4 p-3 bg-red-50 border-[1.5px] border-red-500 rounded-xl text-sm font-sans text-red-900 font-bold">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="loginpage-institutional-email" className="block text-sm font-sans font-semibold mb-1.5 text-[#2b2622]">
                  Institutional Email
                </label>
                <input id="loginpage-institutional-email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="name@bmsce.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-3 bg-white text-[#2b2622] placeholder:text-zinc-600 focus:outline-none focus:shadow-[2px_2px_0px_#2b2622] transition-all"
                />
                <span className="text-xs text-zinc-700 mt-1 flex items-center gap-1">
                  <ShieldCheck size={11} className="text-emerald-600" /> Official @bmsce.ac.in email required
                </span>
              </div>

              <PasswordField key={mode} creating={false} value={password} onChange={setPassword} />

              <button
                type="submit"
                disabled={submitting}
                className="w-full disabled:opacity-60 bg-[#a6351b] text-white text-sm font-semibold py-3 rounded-xl border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center gap-2 hover:bg-[#AA3D22] transition-all active:translate-x-0.5 active:translate-y-0.5"
              >
                {submitting ? 'Signing in…' : 'Sign In to Campusly'} <ArrowRight size={14} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label htmlFor="loginpage-full-name" className="block text-sm font-sans font-semibold mb-1.5">
                  Full Name *
                </label>
                <input id="loginpage-full-name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g., Priya Nair"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-2.5 bg-white text-[#2b2622] placeholder:text-zinc-600"
                />
              </div>

              <div>
                <label htmlFor="loginpage-bmsce-email" className="block text-sm font-sans font-semibold mb-1.5">
                  BMSCE Email *
                </label>
                <input id="loginpage-bmsce-email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="name@bmsce.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-2.5 bg-white text-[#2b2622] placeholder:text-zinc-600"
                />
              </div>

              <PasswordField key={mode} creating={true} value={password} onChange={setPassword} />

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="loginpage-usn" className="block text-sm font-semibold mb-1.5">USN</label>
                  <input id="loginpage-usn"
                    type="text"
                    placeholder="1BM23CS099"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    className={`w-full text-sm font-sans border-[1.5px] rounded-xl p-2 bg-white text-[#2b2622] placeholder:text-zinc-600 uppercase ${
                      usnBranchError ? 'border-red-500' : 'border-[#2b2622]'
                    }`}
                  />
                </div>
                <div>
                  <label htmlFor="loginpage-branch" className="block text-sm font-semibold mb-1.5">Branch</label>
                  <select id="loginpage-branch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-2 bg-white text-[#2b2622] placeholder:text-zinc-600"
                  >
                    {ALLOWED_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b === 'AIML' ? 'AI & ML (AIML)' : b}
                      </option>
                    ))}
                  </select>
                </div>
                {usnBranchError && (
                  <div className="col-span-2 text-xs text-red-700 font-bold">
                    {usnBranchError}
                  </div>
                )}
                <div>
                  <label htmlFor="loginpage-semester" className="block text-sm font-semibold mb-1.5">Semester</label>
                  <input id="loginpage-semester"
                    type="number"
                    min={1}
                    max={8}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-2 bg-white text-[#2b2622] placeholder:text-zinc-600"
                  />
                </div>
                <div>
                  <label htmlFor="loginpage-grad-year" className="block text-sm font-semibold mb-1.5">Grad Year</label>
                  <input id="loginpage-grad-year"
                    type="number"
                    min={2020}
                    max={2040}
                    value={gradYear}
                    onChange={(e) => setGradYear(e.target.value)}
                    className="w-full text-sm font-sans border-[1.5px] border-[#2b2622] rounded-xl p-2 bg-white text-[#2b2622] placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full disabled:opacity-60 bg-[#a6351b] text-white text-sm font-semibold py-3 rounded-xl border-[1.5px] border-[#2b2622] shadow-[2px_2px_0px_#2b2622] flex items-center justify-center gap-2 hover:bg-[#AA3D22] transition-all"
              >
                {submitting ? 'Creating Account…' : 'Create Student Account'} <ArrowRight size={14} />
              </button>
            </form>
          )}
        </div>

        <div className="relative z-10 text-center border-t border-zinc-300 pt-3">
          <p className="text-xs text-zinc-700 font-medium">
            Autonomous Student Affairs &amp; Clubs Directorate • BMSCE
          </p>
        </div>
      </div>
    </div>
  );
}
