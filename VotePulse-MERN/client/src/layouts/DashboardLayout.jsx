import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, Check, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, UserRound, Vote, X, Users, UserCog, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useRealtime } from '../context/RealtimeContext.jsx';

const voterItems = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Available Polls', to: '/dashboard/polls', icon: Vote },
  { label: 'My Votes', to: '/dashboard/my-votes', icon: Check },
  { label: 'Results & Analytics', to: '/dashboard/analytics', icon: BarChart3 },
];
const adminItems = [
  { label: 'Admin Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Manage Polls', to: '/dashboard/polls', icon: Vote },
  { label: 'Create Poll', to: '/dashboard/polls/new', icon: PlusCircle },
  { label: 'Manage Candidates', to: '/dashboard/candidates', icon: Users },
  { label: 'Results & Analytics', to: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Manage Users', to: '/dashboard/users', icon: UserCog },
];
const accountItems = [
  { label: 'My Profile', to: '/dashboard/profile', icon: UserRound },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings },
];
const titles = {
  '/dashboard': ['Overview', 'Here’s what’s happening across your voting space.'],
  '/dashboard/polls': ['Available Polls', 'Explore polls that may be open for participation.'],
  '/dashboard/polls/new': ['Create Poll', 'Add a new poll to VotePulse.'],
  '/dashboard/my-votes': ['My Votes', 'Review your participation history.'],
  '/dashboard/analytics': ['Results & Analytics', 'A summary of voting activity and published results.'],
  '/dashboard/profile': ['My Profile', 'View your VotePulse account information.'],
  '/dashboard/settings': ['Settings', 'Manage your account preferences.'],
  '/dashboard/candidates': ['Manage Candidates', 'Edit candidate options attached to your polls.'],
  '/dashboard/users': ['Manage Users', 'Review VotePulse account administration.'],
};

function Brand() {
  return <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-blue-700 text-white shadow-sm"><Vote size={21} /></span><span className="text-lg font-bold tracking-tight text-slate-950">VotePulse<span className="ml-1 text-blue-700">.</span></span></div>;
}

function Sidebar({ close }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function handleLogout() {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await logout(); navigate('/login', { replace: true }); }
    catch { setError('Logout could not be completed. Please try again.'); setBusy(false); }
  }
  const linkClass = ({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-100' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`;
  const navItems = user?.role === 'admin' ? adminItems : voterItems;
  return <>
    <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5"><Brand /><button type="button" onClick={close} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Close navigation"><X size={20} /></button></div>
    <div className="flex flex-1 flex-col px-3 py-6">
      <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${user?.role === 'admin' ? 'bg-indigo-100 text-indigo-800' : 'bg-blue-100 text-blue-800'}`}>{user?.role === 'admin' ? 'Administrator' : 'Voter'}</span></div>
      <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Workspace</p>
      <nav className="space-y-1" aria-label="Main navigation">{navItems.map(({ label, to, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={close} className={linkClass}><Icon size={18} className="shrink-0" />{label}</NavLink>)}</nav>
      <p className="px-3 pb-2 pt-8 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Account</p>
      <nav className="space-y-1" aria-label="Account navigation">{accountItems.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} onClick={close} className={linkClass}><Icon size={18} className="shrink-0" />{label}</NavLink>)}</nav>
      <div className="mt-auto pt-8"><div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5"><div className="flex items-center gap-2 text-sm font-semibold text-blue-950"><ShieldCheck size={17} className="text-blue-700" />Secure by design</div><p className="mt-1.5 text-xs leading-5 text-slate-600">Your sign-in is protected with a secure session.</p></div>
        {error && <p role="alert" className="mb-3 px-2 text-xs text-red-700">{error}</p>}
        <button type="button" onClick={handleLogout} disabled={busy} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-60"><LogOut size={18} />{busy ? 'Signing out…' : 'Log out'}</button>
      </div>
    </div>
  </>;
}

function Topbar({ user, title, description, onMenu }) {
  const { status } = useRealtime();
  const initials = (user?.name || 'V').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-9">
    <div className="flex min-w-0 items-center gap-3"><button type="button" onClick={onMenu} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={21} /></button><div className="hidden min-w-0 sm:block"><p className="truncate text-sm font-semibold text-slate-900">{title}</p><p className="truncate text-xs text-slate-500">{description}</p></div></div>
    <div className="flex items-center gap-2 sm:gap-4"><span role="status" aria-label={`Live updates ${status}`} title={`Live updates ${status}`} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status === 'connected' ? 'bg-emerald-50 text-emerald-700' : status === 'unavailable' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}><span className={`size-1.5 rounded-full ${status === 'connected' ? 'bg-emerald-500' : status === 'unavailable' ? 'bg-amber-500' : 'bg-slate-400'}`} />{status === 'connected' ? 'Live' : status === 'unavailable' ? 'Reconnecting' : 'Connecting'}</span><label className="relative hidden md:block"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input placeholder="Search dashboard" className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50 lg:w-60" /></label><button type="button" aria-label="Notifications (coming soon)" title="Notifications are not available yet" className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"><Bell size={19} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-blue-600" /></button><div className="hidden h-8 w-px bg-slate-200 sm:block" /><div className="flex items-center gap-2.5"><div className="grid size-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-800 ring-2 ring-white">{initials}</div><div className="hidden max-w-36 sm:block"><p className="truncate text-sm font-semibold text-slate-900">{user?.name || 'Voter'}</p><p className="text-xs capitalize text-slate-500">{user?.role || 'voter'}</p></div></div></div>
  </header>;
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const [baseTitle, baseDescription] = titles[location.pathname] || titles['/dashboard'];
  const title = location.pathname === '/dashboard' && user?.role === 'admin' ? 'Admin Overview' : baseTitle;
  const description = location.pathname === '/dashboard' && user?.role === 'admin' ? 'Manage polls, users and election activity.' : baseDescription;
  const pageTitle = location.pathname.endsWith('/edit') ? 'Edit Poll' : title;
  return <div className="min-h-screen bg-slate-50/80 lg:flex">
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:flex"><Sidebar /></aside>
    {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/40" /><aside className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col bg-white shadow-2xl"><Sidebar close={() => setMobileOpen(false)} /></aside></div>}
    <div className="min-w-0 flex-1 lg:pl-64"><Topbar user={user} title={pageTitle} description={description} onMenu={() => setMobileOpen(true)} /><main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9"><div className="mb-6 sm:hidden"><p className="text-lg font-bold text-slate-950">{pageTitle}</p><p className="mt-1 text-sm text-slate-500">{description}</p></div><Outlet /></main></div>
  </div>;
}
