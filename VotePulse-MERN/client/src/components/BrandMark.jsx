import { Vote } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BrandMark() {
  return (
    <Link className="inline-flex items-center gap-3" to="/" aria-label="VotePulse home">
      <span className="grid size-10 place-items-center rounded-xl bg-blue-700 text-white shadow-sm">
        <Vote size={21} strokeWidth={2.2} />
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-950">VotePulse</span>
    </Link>
  );
}
