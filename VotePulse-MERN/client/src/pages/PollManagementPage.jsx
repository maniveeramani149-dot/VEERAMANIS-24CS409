import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, CalendarClock, ChevronDown, CirclePlus, RefreshCw, Search, UsersRound, Vote } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import CandidateCard from '../components/CandidateCard.jsx';
import { FeedbackMessage, LoadingState } from '../components/Feedback.jsx';
import { fetchCandidates } from '../services/candidateService.js';
import { deletePoll, fetchPolls } from '../services/pollService.js';
import { getApiErrorMessage } from '../utils/formValidation.js';
import { useRealtime } from '../context/RealtimeContext.jsx';

function lifecycleStatus(poll) {
  const now = Date.now();
  if (now < new Date(poll.startsAt).getTime()) return 'upcoming';
  if (now <= new Date(poll.endsAt).getTime()) return 'active';
  return 'completed';
}

function dateTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

const statusStyle = { upcoming: 'bg-blue-50 text-blue-700', active: 'bg-emerald-50 text-emerald-700', completed: 'bg-slate-100 text-slate-600' };

function CandidatePreview({ poll }) {
  const [open, setOpen] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  async function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (loaded) return;
    setLoading(true); setError('');
    try { setCandidates(await fetchCandidates(poll._id)); setLoaded(true); }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not load this poll’s candidates.')); }
    finally { setLoading(false); }
  }
  return <div className="mt-4 border-t border-slate-100 pt-3"><button type="button" onClick={toggle} aria-expanded={open} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"><UsersRound size={16} />{open ? 'Hide' : 'View'} candidates<ChevronDown size={15} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} /></button>{open && <div className="mt-3 space-y-2">{loading ? <p className="text-sm text-slate-500">Loading candidates…</p> : error ? <FeedbackMessage>{error}</FeedbackMessage> : candidates.length ? candidates.map((candidate) => <CandidateCard key={candidate._id} candidate={candidate} />) : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No candidates have been added to this poll.</p>}</div>}</div>;
}

export default function PollManagementPage() {
  const { socket } = useRealtime();
  const { user } = useAuth();
  const location = useLocation();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [query, setQuery] = useState('');
  const isAdmin = user?.role === 'admin';

  const load = useCallback(async (isRefresh = false) => {
    setError('');
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try { setPolls(await fetchPolls()); }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not load polls. Please try again.')); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => { void load(true); };
    for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.on(eventName, refresh);
    return () => {
      for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.off(eventName, refresh);
    };
  }, [socket, load]);

  async function handleDelete(poll) {
    if (!window.confirm(`Delete “${poll.title}”? This cannot be undone.`)) return;
    setError(''); setNotice('');
    try { await deletePoll(poll._id); setPolls((current) => current.filter((item) => item._id !== poll._id)); setNotice('Poll deleted successfully.'); }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Unable to delete this poll. It may have linked election records.')); }
  }

  const visiblePolls = polls.filter((poll) => `${poll.title} ${poll.description} ${poll.category}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Poll directory</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Available polls</h1><p className="mt-1 text-sm text-slate-500">Poll records and candidate options from VotePulse.</p></div><div className="flex flex-wrap gap-2">{isAdmin && <Link to="/dashboard/polls/new" className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"><CirclePlus size={17} />Create poll</Link>}<button type="button" onClick={() => load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />Refresh</button></div></div>
    {error && <FeedbackMessage>{error}</FeedbackMessage>}{notice && <FeedbackMessage type="success">{notice}</FeedbackMessage>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div className="flex items-center gap-2"><h2 className="font-semibold text-slate-950">Poll directory</h2><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{polls.length}</span></div><label className="relative"><span className="sr-only">Search polls</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search polls" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 sm:w-64" /></label></div>
      {loading ? <LoadingState label="Loading poll records…" /> : visiblePolls.length === 0 ? <div className="px-6 py-16 text-center"><span className="mx-auto grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-700"><Vote size={22} /></span><h3 className="mt-4 font-semibold text-slate-900">{polls.length ? 'No matching polls' : 'No polls yet'}</h3><p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{polls.length ? 'Try another search term.' : isAdmin ? 'Create a poll to add the first record to this directory.' : 'There are no poll records to show right now.'}</p>{isAdmin && polls.length === 0 && <Link to="/dashboard/polls/new" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"><CirclePlus size={16} />Create poll</Link>}</div> : <div className="divide-y divide-slate-100">{visiblePolls.map((poll) => { const status = lifecycleStatus(poll); return <article key={poll._id} className="p-5 transition hover:bg-slate-50/50 sm:px-6"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{poll.title}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle[status]}`}>{status}</span></div><p className="mt-1.5 line-clamp-2 max-w-3xl text-sm text-slate-500">{poll.description || 'No description provided.'}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500"><span className="font-medium text-slate-700">{poll.category || 'Uncategorized'}</span><span className="inline-flex items-center gap-1.5"><CalendarClock size={14} />{dateTime(poll.startsAt)} – {dateTime(poll.endsAt)}</span><span>Created {dateTime(poll.createdAt)}</span></div></div>{isAdmin && <div className="flex shrink-0 gap-2"><Link to={`/dashboard/polls/${poll._id}/edit`} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800">Edit</Link><button type="button" onClick={() => handleDelete(poll)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700">Delete</button></div>}</div><CandidatePreview poll={poll} /></article>; })}</div>}
      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">Poll lifecycle status is calculated from the schedule stored with each poll.</div>
    </section>
  </div>;
}
