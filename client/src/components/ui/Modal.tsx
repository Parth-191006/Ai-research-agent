import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-ink/55 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md animate-fade-up overflow-hidden rounded-[3px] border border-ink bg-card p-6 shadow-[8px_8px_0_0_rgba(20,19,15,0.85)]">
        <div className="absolute inset-x-0 top-0 flex h-[3px]" aria-hidden>
          <span className="flex-1 bg-brand-500" />
          <span className="w-10 bg-electric" />
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.015em] text-ink">{title}</h2>
            {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] p-1.5 text-muted transition hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children && <div className="mt-5">{children}</div>}
        {footer && <div className="mt-6 flex justify-end gap-2 border-t border-ink/10 pt-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
