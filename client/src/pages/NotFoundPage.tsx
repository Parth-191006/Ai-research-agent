import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonClasses } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
      <div className="pointer-events-none absolute top-1/3 h-[320px] w-[520px] rounded-full bg-brand-600/15 blur-[110px]" aria-hidden />
      <div className="relative">
        <Logo to="/" className="justify-center" />
        <p className="mt-10 font-mono text-xs tracking-[0.3em] text-brand-300">ERROR 404</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white">This page does not exist</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          The link may be old, or the research project was deleted. Head back to your workspace to continue.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/app" className={buttonClasses('primary', 'lg')}>
            <Compass className="h-4 w-4" aria-hidden /> Open workspace
          </Link>
          <Link to="/" className={buttonClasses('secondary', 'lg')}>
            Go to home page
          </Link>
        </div>
      </div>
    </div>
  );
}
