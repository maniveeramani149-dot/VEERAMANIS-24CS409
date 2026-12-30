import BrandMark from '../components/BrandMark.jsx';
import PhaseBadge from '../components/PhaseBadge.jsx';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <BrandMark />
          <PhaseBadge />
        </div>
      </header>
      {children}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <span>VotePulse · Election management foundation</span>
          <span>Built with care for clarity, access, and trust.</span>
        </div>
      </footer>
    </div>
  );
}
