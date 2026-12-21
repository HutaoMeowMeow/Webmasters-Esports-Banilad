import { CircleDot, Clock, Radio, XCircle } from 'lucide-react';
import { MATCH_STATUS_LABELS, MATCH_STATUS_STYLES } from '../../modules/matchStatus';

const ICONS = {
  upcoming: Clock,
  ongoing: Radio,
  completed: CircleDot,
  postponed: XCircle,
};

export default function StatusBadge({ status = 'upcoming', className = '' }) {
  const Icon = ICONS[status] || Clock;
  const label = MATCH_STATUS_LABELS[status] || 'Upcoming';
  const style = MATCH_STATUS_STYLES[status] || MATCH_STATUS_STYLES.upcoming;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider ${style} ${className}`}
    >
      {status === 'ongoing' ? (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-300" />
        </span>
      ) : (
        <Icon className="h-3 w-3" />
      )}
      {label}
    </span>
  );
}
