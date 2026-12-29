import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/app';
  return raw;
}

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user && !submitting) return <Navigate to={next} replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Try again.');
      setSubmitting(false);
    }
  };

  const registerHref = `/register${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`;

  return (
    <AuthLayout>
      <div>
        <p className="font-serif text-[19px] italic leading-none text-brand-600">Welcome back</p>
        <h1 className="mt-3 font-display text-[2.5rem] font-bold leading-[0.98] tracking-[-0.035em] text-ink">Sign in to Vellum</h1>
        <p className="mt-2 text-base leading-relaxed text-muted">Continue your research and open your saved reports.</p>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-base text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
          <Field label="Email" htmlFor="login-email">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="pl-10"
              />
            </div>
          </Field>

          <Field label="Password" htmlFor="login-password">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                className="pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-ink/[0.045] hover:text-ink-soft"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? 'Signing in…' : 'Sign in'}
            {!submitting && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
        </form>

        <p className="mt-7 text-center text-base text-muted">
          New to Vellum?{' '}
          <Link to={registerHref} className="font-semibold text-brand-600 underline decoration-brand-500/40 underline-offset-4 transition hover:text-ink">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
