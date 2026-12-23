import { useEffect } from 'react';

export function useDocumentTitle(title: string, suffix = 'Vellum'): void {
  useEffect(() => {
    document.title = title ? `${title} · ${suffix}` : suffix;
  }, [title, suffix]);
}
