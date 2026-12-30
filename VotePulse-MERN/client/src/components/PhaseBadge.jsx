import { ShieldCheck } from 'lucide-react';

export default function PhaseBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
      <ShieldCheck size={14} /> Trusted online polls
    </span>
  );
}
