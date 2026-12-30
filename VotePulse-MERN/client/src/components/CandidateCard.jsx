import { UserRound } from 'lucide-react';

export default function CandidateCard({ candidate, actions }) {
  return <article className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-800"><UserRound size={19} /></span>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{candidate.name}</h3><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Option {candidate.displayOrder + 1}</span></div>
      {candidate.description && <p className="mt-1 text-sm leading-6 text-slate-600">{candidate.description}</p>}
    </div>
    {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
  </article>;
}
