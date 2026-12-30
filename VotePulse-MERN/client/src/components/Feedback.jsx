export function FeedbackMessage({ type = 'error', children }) {
  const styles = type === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-red-200 bg-red-50 text-red-700';
  return <div role={type === 'error' ? 'alert' : 'status'} className={`rounded-xl border p-3.5 text-sm ${styles}`}>{children}</div>;
}

export function LoadingState({ label = 'Loading…' }) {
  return <div className="grid min-h-48 place-items-center" role="status"><span className="flex items-center gap-3 text-sm text-slate-500"><span className="size-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-700" />{label}</span></div>;
}
