import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface MarkCompleteRatingModalProps {
  open: boolean;
  onClose: () => void;
  counterpartLabel: string;
  counterpartRole: string;
  onConfirm: (rating: number) => void;
  loading: boolean;
}

export function MarkCompleteRatingModal({
  open,
  onClose,
  counterpartLabel,
  counterpartRole,
  onConfirm,
  loading,
}: MarkCompleteRatingModalProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setRating(null);
      setHover(null);
    }
  }, [open]);

  const display = hover ?? rating ?? 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) onClose();
      }}
      title={`Rate this ${counterpartRole}`}
    >
      <div className="space-y-5">
        <p className="text-sm text-gray-600">
          Choose a star rating before marking this collaboration complete.
          {counterpartLabel ? (
            <>
              {' '}
              <span className="font-medium text-gray-900">{counterpartLabel}</span>
            </>
          ) : null}
        </p>
        <div
          className="flex items-center justify-center gap-1 py-2"
          onMouseLeave={() => setHover(null)}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={loading}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-1 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              aria-label={`${n} stars`}
            >
              <Star
                className={`h-9 w-9 ${
                  n <= display ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            type="button"
            disabled={loading}
            onClick={() => {
              if (!loading) onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            loading={loading}
            disabled={rating == null}
            onClick={() => rating != null && onConfirm(rating)}
          >
            Mark complete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
