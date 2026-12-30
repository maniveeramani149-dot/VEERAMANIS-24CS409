
import { lazy, Suspense } from 'react';
import { Navigate, Link, Route, Routes } from 'react-router-dom';

import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminRoute from './components/AdminRoute.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout.jsx'));

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-semibold text-blue-700">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Page not found
        </h1>
        <Link
          className="mt-5 inline-flex text-blue-700 hover:text-blue-900"
          to="/login"
        >
          Go to Login
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Loading workspace…</main>}><DashboardLayout /></Suspense>}>
          <Route index element={<DashboardPage />} />
          <Route path="polls" element={<DashboardPage />} />
          <Route path="my-votes" element={<DashboardPage />} />
          <Route path="analytics" element={<DashboardPage />} />
          <Route path="profile" element={<DashboardPage />} />
          <Route path="settings" element={<DashboardPage />} />
          <Route element={<AdminRoute />}>
            <Route path="polls/new" element={<DashboardPage />} />
            <Route path="polls/:id/edit" element={<DashboardPage />} />
            <Route path="candidates" element={<DashboardPage />} />
            <Route path="users" element={<DashboardPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
