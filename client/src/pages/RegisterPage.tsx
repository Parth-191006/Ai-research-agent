import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { safeNext } from './LoginPage';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const topic = params.get('topic')?.slice(0, 1500) ?? '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user && !submitting) return <Navigate to={next === '/app' && topic ? `/app/new?topic=${encodeURIComponent(topic)}` : next} replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await register(name, email, password);
      if (next === '/app' && topic) navigate(`/app/new?topic=${encodeURIComponent(topic)}`, { replace: true });
      else navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account. Try again.');
      setSubmitting(false);
    }
  };

  const loginSearch = new URLSearchParams();
  if (params.get('next')) loginSearch.set('next', next);
  if (topic) loginSearch.set('topic', topic);
  const loginHref = `/login${loginSearch.toString() ? `?${loginSearch.toString()}` : ''}`;

  return (
    <AuthLayout>
      <div>
        <p className="text-[13px] font-medium text-muted">Get started</p>
        <h1 className="mt-2 font-display text-[2.5rem] font-medium leading-[1.05] tracking-[-0.01em] text-ink">Create your workspace</h1>
        <p className="mt-2 text-base leading-relaxed text-muted">
          Start with any question. You can pick the depth and scope before the agent begins.
        </p>

        {topic && (
          <div className="mt-5 rounded-lg border border-line bg-paper px-4 py-3 text-base text-ink-soft">
            <span className="text-[13px] font-semibold text-muted">Your question</span>
            <p className="mt-1 line-clamp-2 leading-relaxed">{topic}</p>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-base text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
          <Field label="Full name" htmlFor="register-name">
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ada Lovelace"
                className="pl-10"
              />
            </div>
          </Field>

          <Field label="Email" htmlFor="register-email">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                id="register-email"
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

          <Field label="Password" htmlFor="register-password" hint="At least 8 characters. Stored only as a bcrypt hash.">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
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
            {submitting ? 'Creating account…' : 'Create account'}
            {!submitting && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
        </form>

        <p className="mt-7 text-center text-base text-muted">
          Already have an account?{' '}
          <Link to={loginHref} className="font-medium text-brand-600 underline decoration-brand-500/30 underline-offset-2 transition hover:text-muted">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
