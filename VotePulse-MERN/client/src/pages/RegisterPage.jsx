
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Vote } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage, validateRegistration } from '../utils/formValidation.js';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [show, setShow] = useState({
    password: false,
    confirmPassword: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (event) =>
    {
      const { name, value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: '', form: '' }));
    };

  const validate = () => {
    const next = validateRegistration(values);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  async function submit(event) {
    event.preventDefault();

    if (loading || !validate()) return;

    setLoading(true);

    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });

      navigate('/dashboard', { replace: true });
    } catch (error) {
      setErrors({ ...(error.fields || {}), form: error.message || getApiErrorMessage(error, 'Unable to create your account. Please try again.') });
    } finally {
      setLoading(false);
    }
  }

  const passwordField = (field, label, autocomplete) => (
    <div>
      <label
        htmlFor={field}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={field}
          name={field}
          type={show[field] ? 'text' : 'password'}
          value={values[field]}
          onChange={update}
          autoComplete={autocomplete}
          required
          className={`${inputClass} pr-12 ${errors[field] ? 'border-red-400 focus:border-red-500 focus:ring-red-50' : ''}`}
          aria-invalid={Boolean(errors[field])}
          aria-describedby={
            errors[field] ? `${field}-error` : undefined
          }
        />

        <button
          type="button"
          onClick={() =>
            setShow((current) => ({
              ...current,
              [field]: !current[field],
            }))
          }
          aria-label={
            show[field]
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-700"
        >
          {show[field] ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>

      {errors[field] && (
        <p id={`${field}-error`} className="mt-1.5 text-sm text-red-600">
          {errors[field]}
        </p>
      )}
    </div>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 sm:py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-blue-950/10 md:grid-cols-2">
        <section className="hidden flex-col justify-between bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 p-12 text-white md:flex">
          <div>
            <Link to="/" className="flex items-center gap-3">
              <span className="rounded-xl bg-white/15 p-3">
                <Vote size={27} />
              </span>
              <span className="text-2xl font-bold">VotePulse</span>
            </Link>

            <h1 className="mt-20 text-4xl font-bold leading-tight">
              Your voice belongs in the conversation.
            </h1>

            <p className="mt-5 leading-relaxed text-blue-100">
              Create an account to take part in secure, transparent online elections.
            </p>
          </div>

          <div className="flex items-center gap-3 text-sm text-blue-100">
            <ShieldCheck size={21} />
            A secure place for every voice.
          </div>
        </section>

        <section className="p-7 sm:p-10 lg:p-12">
          <Link
            to="/"
            className="mb-7 flex items-center gap-3 md:hidden"
          >
            <span className="rounded-xl bg-blue-700 p-3 text-white">
              <Vote size={24} />
            </span>
            <span className="text-2xl font-bold text-slate-900">
              VotePulse
            </span>
          </Link>

          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Join VotePulse
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Create your account
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            A few details are all you need to get started.
          </p>

          <form onSubmit={submit} noValidate className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Full name
              </label>

              <input
                id="name"
                name="name"
                value={values.name}
                onChange={update}
                autoComplete="name"
                required
                className={`${inputClass} ${errors.name ? 'border-red-400 focus:border-red-500 focus:ring-red-50' : ''}`}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />

              {errors.name && (
                <p id="name-error" className="mt-1.5 text-sm text-red-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={values.email}
                onChange={update}
                autoComplete="email"
                maxLength={254}
                required
                className={`${inputClass} ${errors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-50' : ''}`}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />

              {errors.email && (
                <p id="email-error" className="mt-1.5 text-sm text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            {passwordField('password', 'Password', 'new-password')}

            {passwordField(
              'confirmPassword',
              'Confirm password',
              'new-password'
            )}

            <p className="text-xs text-slate-500">
              Password is required and may contain up to 72 UTF-8 bytes.
            </p>

            {errors.form && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {errors.form}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3.5 font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}

              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-700 hover:text-blue-900"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-7 text-center text-xs text-slate-400">
            © 2026 VotePulse. Secure and transparent elections.
          </p>
        </section>
      </div>
    </main>
  );
}
