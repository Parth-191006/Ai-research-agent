import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonClasses } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <Logo to="/" className="justify-center" />
      <p className="mt-10 font-serif text-[19px] italic leading-none text-brand-600">Error 404</p>
      <h1 className="mt-3 font-display text-[2.4rem] font-bold leading-[1.0] tracking-[-0.03em] text-ink">This page does not exist</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted">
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
  );
}
