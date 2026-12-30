import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BarChart3, CalendarClock, CirclePlus, RefreshCw, ShieldCheck, Vote } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import CandidateManagementPage from './CandidateManagementPage.jsx';
import PollFormPage from './PollFormPage.jsx';
import PollManagementPage from './PollManagementPage.jsx';
import { FeedbackMessage, LoadingState } from '../components/Feedback.jsx';
import { fetchPolls } from '../services/pollService.js';
import { getApiErrorMessage } from '../utils/formValidation.js';
import { useRealtime } from '../context/RealtimeContext.jsx';

function pollStatus(poll) {
  const now = Date.now();
  if (now < new Date(poll.startsAt).getTime()) return 'upcoming';
  if (now <= new Date(poll.endsAt).getTime()) return 'active';
  return 'completed';
}

function usePollData() {
  const { socket } = useRealtime();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setPolls(await fetchPolls()); }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not load poll information.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => { void load(); };
    for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.on(eventName, refresh);
    return () => {
      for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.off(eventName, refresh);
    };
  }, [socket, load]);
  return { polls, loading, error, reload: load };
}

function Overview() {
  const { user } = useAuth();
  const { polls, loading, error, reload } = usePollData();
  const counts = polls.reduce((result, poll) => {
    result[pollStatus(poll)] += 1;
    return result;
  }, { active: 0, upcoming: 0, completed: 0 });
  const cards = [
    { label: 'All polls', value: polls.length, icon: Vote, tone: 'bg-blue-50 text-blue-700' },
    { label: 'Active now', value: counts.active, icon: CalendarClock, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Upcoming', value: counts.upcoming, icon: CirclePlus, tone: 'bg-cyan-50 text-cyan-800' },
    { label: 'Completed', value: counts.completed, icon: BarChart3, tone: 'bg-slate-100 text-slate-700' },
  ];
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">Good to see you, {user?.name?.split(' ')[0] || 'Voter'}</h1><p className="mt-1.5 text-sm text-slate-500">Your workspace summary from VotePulse poll records.</p></div><button type="button" onClick={reload} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh</button></div>
    {error && <FeedbackMessage>{error}</FeedbackMessage>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, icon: Icon, tone }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className={`grid size-11 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span><p className="mt-5 text-3xl font-bold tracking-tight text-slate-950">{loading ? '—' : value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></article>)}</div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-semibold text-slate-950">Recent polls</h2><p className="mt-1 text-xs text-slate-500">Live records returned by the VotePulse API.</p></div><Link to="/dashboard/polls" className="text-sm font-semibold text-blue-700 hover:text-blue-900">View all</Link></div>
      {loading ? <LoadingState label="Loading poll records…" /> : polls.length === 0 ? <p className="px-6 py-12 text-center text-sm text-slate-500">No polls are available yet.</p> : <div className="divide-y divide-slate-100">{[...polls].slice(0, 5).map((poll) => <Link key={poll._id} to="/dashboard/polls" className="flex flex-col gap-2 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><p className="font-semibold text-slate-900">{poll.title}</p><p className="mt-1 text-sm text-slate-500">{poll.category || 'Uncategorized'} · {poll.description || 'No description provided.'}</p></div><span className="w-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{pollStatus(poll)}</span></Link>)}</div>}
    </section>
  </div>;
}

function ProfilePage() {
  const { user } = useAuth();
  const initials = (user?.name || 'V').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <div className="mx-auto max-w-3xl space-y-5"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950">My profile</h1><p className="mt-1 text-sm text-slate-500">Your account information from the authenticated session.</p></div><section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-4 border-b border-slate-100 pb-6"><div className="grid size-14 place-items-center rounded-2xl bg-blue-100 text-lg font-bold text-blue-800">{initials}</div><div><h2 className="text-lg font-semibold text-slate-950">{user?.name}</h2><p className="text-sm text-slate-500">{user?.email}</p></div></div><dl className="grid gap-5 pt-6 sm:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Full name</dt><dd className="mt-2 text-sm font-medium text-slate-800">{user?.name}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email address</dt><dd className="mt-2 break-all text-sm font-medium text-slate-800">{user?.email}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account role</dt><dd className="mt-2 capitalize text-sm font-medium text-slate-800">{user?.role}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account status</dt><dd className="mt-2 text-sm font-medium text-emerald-700">Active</dd></div></dl></section></div>;
}

function InfoPage({ title, text, icon: Icon = ShieldCheck }) {
  return <div className="mx-auto flex min-h-[45vh] max-w-3xl items-center justify-center"><section className="w-full rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-12"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Icon size={25} /></span><h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{title}</h1><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">{text}</p></section></div>;
}

function PollAnalytics() {
  const { polls, loading, error, reload } = usePollData();
  const counts = polls.reduce((result, poll) => { result[pollStatus(poll)] += 1; return result; }, { active: 0, upcoming: 0, completed: 0 });
  return <div className="space-y-5"><div className="flex items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950">Poll analytics</h1><p className="mt-1 text-sm text-slate-500">Schedule summary from current poll records. Vote totals are not available in the API yet.</p></div><button type="button" onClick={reload} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"><RefreshCw size={15} />Refresh</button></div>{error && <FeedbackMessage>{error}</FeedbackMessage>}<div className="grid gap-4 sm:grid-cols-3">{Object.entries(counts).map(([label, count]) => <section key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-medium capitalize text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-950">{loading ? '—' : count}</p></section>)}</div></div>;
}

export default function DashboardPages() {
  const { pathname } = useLocation();
  if (pathname === '/dashboard') return <Overview />;
  if (pathname === '/dashboard/polls') return <PollManagementPage />;
  if (pathname === '/dashboard/polls/new' || /^\/dashboard\/polls\/[^/]+\/edit$/.test(pathname)) return <PollFormPage />;
  if (pathname === '/dashboard/candidates') return <CandidateManagementPage />;
  if (pathname === '/dashboard/profile') return <ProfilePage />;
  if (pathname === '/dashboard/analytics') return <PollAnalytics />;
  if (pathname === '/dashboard/my-votes') return <InfoPage title="Voting history" text="Your voting history will appear here when the ballot and participation APIs are available." icon={Vote} />;
  if (pathname === '/dashboard/settings') return <InfoPage title="Account settings" text="Account preference changes are not available in the current API. Your profile and secure sign-in remain available." />;
  if (pathname === '/dashboard/users') return <InfoPage title="User management" text="User administration APIs are not part of the current project functionality." />;
  return <InfoPage title="Page not found" text="This dashboard page does not exist." />;
}
