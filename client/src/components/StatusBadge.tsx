import { Badge } from './ui/Badge';
import { STATUS_META, VERIFICATION_META, isActiveStatus } from '../utils/constants';
import type { ProjectStatus, VerificationStatus } from '../types';
import { cn } from '../utils/cn';

export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const meta = STATUS_META[status] ?? { label: status, tone: 'neutral' as const };
  const active = isActiveStatus(status) && status !== 'PENDING';
  return (
    <Badge tone={meta.tone} className={className}>
      {active && <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-current" aria-hidden />}
      {status === 'PENDING' && <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden />}
      {meta.label}
    </Badge>
  );
}

export function VerificationBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const meta = VERIFICATION_META[status] ?? { label: status, tone: 'neutral' as const };
  return (
    <Badge tone={meta.tone} className={cn('text-[10.5px]', className)}>
      {meta.label}
    </Badge>
  );
}
