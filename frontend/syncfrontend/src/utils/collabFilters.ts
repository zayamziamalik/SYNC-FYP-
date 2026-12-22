import type { CollaborationRequest } from '../types/collaboration';

export type CollabListFilter = 'all' | 'pending' | 'unpaid' | 'declined' | 'paid';

export function filterCollaborations(
  list: CollaborationRequest[],
  filter: CollabListFilter
): CollaborationRequest[] {
  if (filter === 'all') return list;
  return list.filter((c) => {
    const paid = Boolean(c.is_paid);
    switch (filter) {
      case 'pending':
        return c.status === 'PENDING';
      case 'unpaid':
        return c.status === 'ACCEPTED' && !paid;
      case 'declined':
        return c.status === 'REJECTED' || c.status === 'CANCELLED';
      case 'paid':
        return paid;
      default:
        return true;
    }
  });
}

export function countCollabsInFilter(
  list: CollaborationRequest[],
  filter: CollabListFilter
): number {
  return filterCollaborations(list, filter).length;
}
