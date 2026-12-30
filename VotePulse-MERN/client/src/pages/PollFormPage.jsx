import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarClock, CircleCheck } from 'lucide-react';
import { fetchPoll, createPoll, updatePoll } from '../services/pollService.js';
import { getApiErrorMessage, getApiFieldErrors, validatePoll } from '../utils/formValidation.js';

const blank = { title: '', description: '', category: '', startsAt: '', endsAt: '' };
const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50';
const localInputDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function PollFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!editing) return;
    let active = true;
    fetchPoll(id).then((poll) => {
      if (active && poll) setValues({ title: poll.title || '', description: poll.description || '', category: poll.category || '', startsAt: localInputDate(poll.startsAt), endsAt: localInputDate(poll.endsAt) });
      else if (active) setLoadError('Poll not found.');
    }).catch((error) => { if (active) setLoadError(getApiErrorMessage(error, 'Could not load this poll.')); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editing, id]);

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setLoadError('');
  }

  function validate() {
    const next = validatePoll(values);
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setLoadError('');
    if (!validate()) return;
    setSubmitting(true); setErrors({}); setLoadError(''); setSuccess('');
    const payload = { ...values, title: values.title.trim(), description: values.description.trim(), category: values.category.trim(), startsAt: new Date(values.startsAt).toISOString(), endsAt: new Date(values.endsAt).toISOString() };
    try {
      const saved = editing ? await updatePoll(id, payload) : await createPoll(payload);
      setSuccess(editing ? 'Poll changes saved.' : 'Poll created successfully.');
      window.setTimeout(() => navigate('/dashboard/polls', { replace: true, state: { notice: editing ? 'Poll updated successfully.' : 'Poll created successfully.' } }), 700);
      return saved;
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Could not save the poll. Please review the fields and try again.'));
      setErrors(getApiFieldErrors(error));
    } finally { setSubmitting(false); }
  }

  function fieldError(name) { return errors[name]; }
  if (loading) return <div className="grid min-h-64 place-items-center text-sm text-slate-500">Loading poll details…</div>;
  if (loadError && editing && !values.title) return <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{loadError}<Link to="/dashboard/polls" className="ml-2 font-semibold underline">Return to polls</Link></div>;

  return <div className="mx-auto max-w-3xl space-y-5"><Link to="/dashboard/polls" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"><ArrowLeft size={16} />Back to polls</Link>
    <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Poll management</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{editing ? 'Edit poll' : 'Create a poll'}</h1><p className="mt-1 text-sm text-slate-500">{editing ? 'Update the poll details and schedule.' : 'Add the poll details and schedule. Candidate setup is handled separately.'}</p></div>
    {loadError && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"><AlertCircle size={17} />{loadError}</div>}
    {success && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"><CircleCheck size={17} />{success}</div>}
    <form onSubmit={submit} noValidate className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"><div className="space-y-5">
      <div><label htmlFor="title" className="text-sm font-semibold text-slate-800">Poll title <span className="text-red-500">*</span></label><input id="title" name="title" value={values.title} onChange={update} maxLength={200} className={`${inputClass} ${fieldError('title') ? 'border-red-400' : ''}`} aria-invalid={Boolean(fieldError('title'))} aria-describedby={fieldError('title') ? 'poll-title-error' : undefined} />{fieldError('title') && <p id="poll-title-error" className="mt-1 text-xs text-red-600">{fieldError('title')}</p>}</div>
      <div><label htmlFor="description" className="text-sm font-semibold text-slate-800">Description</label><textarea id="description" name="description" value={values.description} onChange={update} maxLength={5000} rows={4} className={`${inputClass} resize-y ${fieldError('description') ? 'border-red-400' : ''}`} placeholder="What is this poll about?" aria-invalid={Boolean(fieldError('description'))} aria-describedby={fieldError('description') ? 'poll-description-error' : undefined} />{fieldError('description') && <p id="poll-description-error" className="mt-1 text-xs text-red-600">{fieldError('description')}</p>}<p className="mt-1 text-right text-xs text-slate-400">{values.description.length}/5000</p></div>
      <div><label htmlFor="category" className="text-sm font-semibold text-slate-800">Category <span className="text-red-500">*</span></label><input id="category" name="category" value={values.category} onChange={update} maxLength={100} required className={`${inputClass} ${fieldError('category') ? 'border-red-400' : ''}`} placeholder="e.g. Community, Education" aria-invalid={Boolean(fieldError('category'))} aria-describedby={fieldError('category') ? 'poll-category-error' : undefined} />{fieldError('category') && <p id="poll-category-error" className="mt-1 text-xs text-red-600">{fieldError('category')}</p>}</div>
      <div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="startsAt" className="flex items-center gap-2 text-sm font-semibold text-slate-800"><CalendarClock size={16} className="text-blue-700" />Start date and time <span className="text-red-500">*</span></label><input id="startsAt" name="startsAt" type="datetime-local" value={values.startsAt} onChange={update} required className={`${inputClass} ${fieldError('startsAt') ? 'border-red-400' : ''}`} aria-invalid={Boolean(fieldError('startsAt'))} aria-describedby={fieldError('startsAt') ? 'poll-start-error' : undefined} />{fieldError('startsAt') && <p id="poll-start-error" className="mt-1 text-xs text-red-600">{fieldError('startsAt')}</p>}</div><div><label htmlFor="endsAt" className="flex items-center gap-2 text-sm font-semibold text-slate-800"><CalendarClock size={16} className="text-blue-700" />End date and time <span className="text-red-500">*</span></label><input id="endsAt" name="endsAt" type="datetime-local" value={values.endsAt} onChange={update} required className={`${inputClass} ${fieldError('endsAt') ? 'border-red-400' : ''}`} aria-invalid={Boolean(fieldError('endsAt'))} aria-describedby={fieldError('endsAt') ? 'poll-end-error' : undefined} />{fieldError('endsAt') && <p id="poll-end-error" className="mt-1 text-xs text-red-600">{fieldError('endsAt')}</p>}</div></div>
      <p className="rounded-xl bg-blue-50 p-3.5 text-xs leading-5 text-blue-900">Poll lifecycle status is determined automatically from the start and end dates. Manage candidate options from the Candidates section after saving.</p>
    </div><div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><Link to="/dashboard/polls" className="rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</Link><button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60">{submitting && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{submitting ? 'Saving…' : editing ? 'Save changes' : 'Create poll'}</button></div></form>
  </div>;
}
