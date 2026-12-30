import { ArrowRight, Check, Layers3, LockKeyhole, Workflow } from 'lucide-react';
import { motion } from 'framer-motion';
import PublicLayout from '../layouts/PublicLayout.jsx';

const foundations = [
  {
    icon: Layers3,
    title: 'A clear foundation',
    description: 'Client and API have separate boundaries, ready for focused modules.',
  },
  {
    icon: LockKeyhole,
    title: 'Security prepared',
    description: 'Security middleware and environment configuration are in place.',
  },
  {
    icon: Workflow,
    title: 'Built to grow',
    description: 'Reusable folders make future election workflows easier to maintain.',
  },
];

export default function HomePage() {
  return (
    <PublicLayout>
      <main>
        <section className="relative isolate overflow-hidden bg-white">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.13),_transparent_48%)]" />
          <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-10 lg:py-28">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <p className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-800">
                <span className="size-2 rounded-full bg-blue-600" /> A more considered way to run elections
              </p>
              <h1 className="max-w-2xl text-5xl font-bold tracking-tight text-slate-950 sm:text-6xl">
                Every voice deserves a <span className="text-blue-700">clear path.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                VotePulse is the foundation for a thoughtful election-management platform. This first step establishes the application structure and development services.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <a href="#foundation" className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                  Explore the foundation <ArrowRight size={16} />
                </a>
                <span className="text-sm text-slate-500">Phase 1 · Project initialization</span>
              </div>
            </motion.div>

            <motion.div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.12 }}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Platform foundation</p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Ready to build</h2>
                </div>
                <span className="grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-700"><Check size={23} /></span>
              </div>
              <div className="my-7 h-px bg-slate-100" />
              <ul className="space-y-5">
                {['React interface with Vite', 'Express API with a health check', 'Environment settings validated at startup', 'Module-ready client and server folders'].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-slate-700">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Check size={14} /></span>{item}
                  </li>
                ))}
              </ul>
              <div className="mt-8 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">API health endpoint</p>
                <code className="mt-2 block text-sm text-slate-800">GET /api/health</code>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="foundation" className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-700">A strong starting point</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Designed for the work ahead</h2>
            <p className="mt-4 leading-7 text-slate-600">The foundation keeps interface, API, and configuration concerns organized as the product develops.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {foundations.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="grid size-11 place-items-center rounded-lg bg-blue-50 text-blue-700"><Icon size={21} /></span>
                <h3 className="mt-5 font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
