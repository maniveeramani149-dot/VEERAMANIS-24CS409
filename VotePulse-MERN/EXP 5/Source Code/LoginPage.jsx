import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Vote, UsersRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState('voter');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(event) {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (user.role !== mode) {
        setError(`This account is registered as ${user.role === 'admin' ? 'an administrator' : 'a voter'}. Choose the matching login option.`);
        return;
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your email and password.');
    } finally {
      setLoading(false);
    }
  }

  const optionClass = (selected) => `flex flex-1 items-center gap-3 rounded-xl border p-3 text-left transition sm:p-4 ${selected ? 'border-blue-700 bg-blue-50 text-blue-950 ring-2 ring-blue-100' : 'border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-slate-50'}`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 sm:py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-blue-950/10 md:grid-cols-2">
        <section className="hidden flex-col justify-between bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 p-12 text-white md:flex">
          <div><Link to="/" className="flex items-center gap-3"><span className="rounded-xl bg-white/15 p-3"><Vote size={27} /></span><span className="text-2xl font-bold">VotePulse</span></Link>
            <h1 className="mt-20 text-4xl font-bold leading-tight">Every voice deserves a clear path.</h1>
            <p className="mt-5 leading-relaxed text-blue-100">Participate in secure, transparent and accessible online elections with VotePulse.</p>
          </div><div className="flex items-center gap-3 text-sm text-blue-100"><ShieldCheck size={21} />Secure voting starts here.</div>
        </section>
        <section className="p-6 sm:p-10 lg:p-12">
          <Link to="/" className="mb-7 flex items-center gap-3 md:hidden"><span className="rounded-xl bg-blue-700 p-3 text-white"><Vote size={24} /></span><span className="text-2xl font-bold text-slate-900">VotePulse</span></Link>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Welcome back</p><h2 className="mt-2 text-3xl font-bold text-slate-900">Sign in to VotePulse</h2><p className="mt-3 text-sm text-slate-500">Choose your account type to continue.</p>
          <div className="mt-6 flex gap-3" role="group" aria-label="Choose login type">
            <button type="button" aria-pressed={mode === 'voter'} onClick={() => { setMode('voter'); setError(''); }} className={optionClass(mode === 'voter')}><UsersRound size={20} /><span><span className="block text-sm font-bold">Voter Login</span><span className="mt-0.5 block text-xs text-slate-500">Participate in polls</span></span></button>
            <button type="button" aria-pressed={mode === 'admin'} onClick={() => { setMode('admin'); setError(''); }} className={optionClass(mode === 'admin')}><ShieldCheck size={20} /><span><span className="block text-sm font-bold">Administrator Login</span><span className="mt-0.5 block text-xs text-slate-500">Manage VotePulse</span></span></button>
          </div>
          <span className={`mt-5 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${mode === 'admin' ? 'bg-indigo-50 text-indigo-800' : 'bg-blue-50 text-blue-800'}`}>{mode === 'admin' ? 'Administrator access' : 'Voter access'}</span>
          <form onSubmit={handleLogin} className="mt-5 space-y-5">
            <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label><input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100" /></div>
            <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label><div className="relative"><input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-700">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button></div></div>
            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3.5 font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{loading && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{loading ? 'Signing in…' : `Sign in as ${mode === 'admin' ? 'administrator' : 'voter'}`}</button>
          </form>
          {mode === 'voter' ? <p className="mt-7 text-center text-sm text-slate-600">New to VotePulse? <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-900">Register as a voter</Link></p> : <p className="mt-7 text-center text-xs text-slate-500">Administrator accounts are provisioned securely. Public administrator registration is unavailable.</p>}
          <p className="mt-7 text-center text-xs text-slate-400">© 2026 VotePulse. Secure and transparent elections.</p>
        </section>
      </div>
    </main>
  );
}
