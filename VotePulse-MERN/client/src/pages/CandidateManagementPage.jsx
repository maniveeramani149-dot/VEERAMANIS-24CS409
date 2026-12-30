import { useCallback, useEffect, useState } from 'react';
import { CirclePlus, Pencil, RefreshCw, Trash2, UsersRound } from 'lucide-react';
import CandidateCard from '../components/CandidateCard.jsx';
import { FeedbackMessage, LoadingState } from '../components/Feedback.jsx';
import { createCandidate, deleteCandidate, fetchCandidates, updateCandidate } from '../services/candidateService.js';
import { fetchPolls } from '../services/pollService.js';
import { getApiErrorMessage, getApiFieldErrors, validateCandidate } from '../utils/formValidation.js';
import { useRealtime } from '../context/RealtimeContext.jsx';

const blank = { name: '', description: '' };
const inputClass = 'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50';

export default function CandidateManagementPage() {
  const { socket } = useRealtime();
  const [polls, setPolls] = useState([]);
  const [pollId, setPollId] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [values, setValues] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [loadingPolls, setLoadingPolls] = useState(true);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    fetchPolls().then((items) => {
      if (!active) return;
      setPolls(items);
      setPollId(items[0]?._id ?? '');
    }).catch((requestError) => {
      if (active) setError(getApiErrorMessage(requestError, 'Could not load polls.'));
    }).finally(() => { if (active) setLoadingPolls(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    let active = true;
    const refreshPolls = () => {
      fetchPolls().then((items) => {
        if (!active) return;
        setPolls(items);
        setPollId((current) => items.some((poll) => poll._id === current) ? current : (items[0]?._id ?? ''));
      }).catch(() => {});
    };
    for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.on(eventName, refreshPolls);
    return () => {
      active = false;
      for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) socket.off(eventName, refreshPolls);
    };
  }, [socket]);

  const loadCandidates = useCallback(async () => {
    if (!pollId) { setCandidates([]); return; }
    setLoadingCandidates(true);
    setError('');
    try { setCandidates(await fetchCandidates(pollId)); }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not load candidates.')); }
    finally { setLoadingCandidates(false); }
  }, [pollId]);

  useEffect(() => { loadCandidates(); }, [loadCandidates]);

  function updateForm(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  }

  async function submitNew(event) {
    event.preventDefault();
    if (saving) return;
    setError(''); setNotice('');
    const name = values.name.trim();
    const validationErrors = validateCandidate(values, candidates);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setSaving(true);
    try {
      const created = await createCandidate(pollId, { ...values, name, displayOrder: candidates.length });
      setCandidates((current) => [...current, created]);
      setValues(blank);
      setNotice('Candidate added.');
    } catch (requestError) { setFieldErrors(getApiFieldErrors(requestError)); setError(getApiErrorMessage(requestError, 'Could not add this candidate.')); }
    finally { setSaving(false); }
  }

  async function submitEdit(event) {
    event.preventDefault();
    if (!editing || saving) return;
    setError(''); setNotice('');
    const validationErrors = validateCandidate(editing, candidates, editing._id);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    const name = editing.name.trim();
    setSaving(true);
    try {
      const updated = await updateCandidate(pollId, editing._id, { name, description: editing.description });
      setCandidates((current) => current.map((item) => item._id === updated._id ? updated : item));
      setEditing(null); setNotice('Candidate changes saved.');
    } catch (requestError) { setFieldErrors(getApiFieldErrors(requestError)); setError(getApiErrorMessage(requestError, 'Could not update this candidate.')); }
    finally { setSaving(false); }
  }

  async function removeCandidate(candidate) {
    if (!window.confirm(`Remove ${candidate.name} from this poll?`)) return;
    setError(''); setNotice('');
    try {
      await deleteCandidate(pollId, candidate._id);
      setCandidates((current) => current.filter((item) => item._id !== candidate._id));
      setNotice('Candidate removed.');
    } catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not remove this candidate.')); }
  }

  if (loadingPolls) return <LoadingState label="Loading polls…" />;
  return <div className="mx-auto max-w-4xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Election setup</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Manage candidates</h1><p className="mt-1 text-sm text-slate-500">Candidate lists are loaded from the selected poll.</p></header>
    {error && <FeedbackMessage>{error}</FeedbackMessage>}
    {notice && <FeedbackMessage type="success">{notice}</FeedbackMessage>}
    {polls.length === 0 ? <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center"><UsersRound className="mx-auto text-blue-700" size={28} /><h2 className="mt-3 font-semibold text-slate-900">Create a poll first</h2><p className="mt-1 text-sm text-slate-500">Candidate options belong to a poll.</p></section> : <>
      <label className="block text-sm font-semibold text-slate-800" htmlFor="candidate-poll">Poll<select id="candidate-poll" required value={pollId} onChange={(event) => { setPollId(event.target.value); setNotice(''); setEditing(null); setFieldErrors({}); }} className={`${inputClass} mt-2 bg-white`}>{polls.map((poll) => <option key={poll._id} value={poll._id}>{poll.title}</option>)}</select></label>
      <form onSubmit={submitNew} noValidate className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-semibold text-slate-950">Add a candidate</h2><div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"><label className="text-sm font-medium text-slate-700">Name<input name="name" value={values.name} onChange={updateForm} maxLength={150} required aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'candidate-name-error' : undefined} className={`${inputClass} mt-1.5 ${fieldErrors.name ? 'border-red-400' : ''}`} />{fieldErrors.name && <span id="candidate-name-error" className="mt-1 block text-xs text-red-600">{fieldErrors.name}</span>}</label><label className="text-sm font-medium text-slate-700">Description<input name="description" value={values.description} onChange={updateForm} maxLength={2000} aria-invalid={Boolean(fieldErrors.description)} aria-describedby={fieldErrors.description ? 'candidate-description-error' : undefined} className={`${inputClass} mt-1.5 ${fieldErrors.description ? 'border-red-400' : ''}`} />{fieldErrors.description && <span id="candidate-description-error" className="mt-1 block text-xs text-red-600">{fieldErrors.description}</span>}</label><button disabled={saving || !pollId} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"><CirclePlus size={16} />{saving ? 'Saving…' : 'Add'}</button></div></form>
      <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-semibold text-slate-950">Candidates</h2><button type="button" onClick={loadCandidates} disabled={loadingCandidates} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={15} className={loadingCandidates ? 'animate-spin' : ''} />Refresh</button></div>
        {loadingCandidates ? <LoadingState label="Loading candidates…" /> : candidates.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">No candidates have been added to this poll.</div> : <div className="space-y-3">{candidates.map((candidate) => editing?._id === candidate._id ? <form key={candidate._id} onSubmit={submitEdit} noValidate className="space-y-3 rounded-xl border border-blue-200 bg-white p-4"><label className="block text-sm font-medium text-slate-700">Name<input value={editing.name} onChange={(event) => { setEditing((item) => ({ ...item, name: event.target.value })); setFieldErrors((current) => ({ ...current, name: '' })); }} maxLength={150} required aria-invalid={Boolean(fieldErrors.name)} className={`${inputClass} mt-1.5 ${fieldErrors.name ? 'border-red-400' : ''}`} />{fieldErrors.name && <span className="mt-1 block text-xs text-red-600">{fieldErrors.name}</span>}</label><label className="block text-sm font-medium text-slate-700">Description<textarea value={editing.description} onChange={(event) => { setEditing((item) => ({ ...item, description: event.target.value })); setFieldErrors((current) => ({ ...current, description: '' })); }} maxLength={2000} rows={2} aria-invalid={Boolean(fieldErrors.description)} className={`${inputClass} mt-1.5 ${fieldErrors.description ? 'border-red-400' : ''}`} />{fieldErrors.description && <span className="mt-1 block text-xs text-red-600">{fieldErrors.description}</span>}</label><div className="flex gap-2"><button disabled={saving} className="rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white">{saving ? 'Saving…' : 'Save'}</button><button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700">Cancel</button></div></form> : <CandidateCard key={candidate._id} candidate={candidate} actions={<><button type="button" onClick={() => { setEditing({ ...candidate }); setError(''); setFieldErrors({}); }} aria-label={`Edit ${candidate.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={16} /></button><button type="button" onClick={() => removeCandidate(candidate)} aria-label={`Remove ${candidate.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={16} /></button></>} />)}</div>}
      </section>
    </>}
  </div>;
}
