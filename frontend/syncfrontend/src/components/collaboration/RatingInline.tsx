import { Star } from 'lucide-react';

interface RatingInlineProps {
  average: number | null | undefined;
  count?: number | null;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}

export function RatingInline({
  average,
  count = 0,
  size = 'sm',
  label,
  className = '',
}: RatingInlineProps) {
  const hasData = average != null && count != null && count > 0;
  const starClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textClass = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${textClass} text-zinc-500 ${className}`}>
      {label ? <span className="text-zinc-600">{label}</span> : null}
      {hasData ? (
        <>
          <span className="inline-flex items-center gap-0.5 text-amber-500">
            <Star className={`${starClass} fill-amber-400 text-amber-400`} />
            <span className="font-medium text-zinc-200">{average.toFixed(1)}</span>
          </span>
          <span className="text-zinc-600">({count} {count === 1 ? 'rating' : 'ratings'})</span>
        </>
      ) : (
        <span className="text-zinc-600">No ratings yet</span>
      )}
    </div>
  );
}
