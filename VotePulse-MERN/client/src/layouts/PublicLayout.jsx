import BrandMark from '../components/BrandMark.jsx';
import PhaseBadge from '../components/PhaseBadge.jsx';
import { Link } from 'react-router-dom';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <BrandMark />
          <nav className="flex items-center gap-3" aria-label="Public navigation">
            <a href="/#foundation" className="hidden text-sm font-medium text-slate-600 hover:text-blue-700 sm:inline">How it works</a>
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Log in</Link>
            <Link to="/register" className="rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800">Register</Link>
            <span className="hidden lg:inline-flex"><PhaseBadge /></span>
          </nav>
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
