import type { CollaborationRequest } from '../../types/collaboration';
import {
  type CollabListFilter,
  countCollabsInFilter,
} from '../../utils/collabFilters';

const FILTERS: { id: CollabListFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'unpaid', label: 'Unpaid' },
  { id: 'declined', label: 'Declined / cancelled' },
  { id: 'paid', label: 'Paid' },
];

type Props = {
  collaborations: CollaborationRequest[];
  value: CollabListFilter;
  onChange: (next: CollabListFilter) => void;
};

export function CollabFilterBar({ collaborations, value, onChange }: Props) {
  if (collaborations.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-zinc-500 mr-1 shrink-0">Filter:</span>
      {FILTERS.map(({ id, label }) => {
        const count = countCollabsInFilter(collaborations, id);
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
              active
                ? 'bg-brand-600/20 border-brand-500/40 text-brand-300'
                : 'bg-surface-50 border-surface-300 text-zinc-400 hover:border-surface-200 hover:text-zinc-200'
            }`}
          >
            {label}
            <span
              className={`tabular-nums ${active ? 'text-brand-400/80' : 'text-zinc-600'}`}
            >
              ({count})
            </span>
          </button>
        );
      })}
    </div>
  );
}
