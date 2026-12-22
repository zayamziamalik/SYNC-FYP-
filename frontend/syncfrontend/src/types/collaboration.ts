import type { InfluencerProfile } from './influencer';

export type CollaborationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type NegotiationPendingWith = 'BUSINESS' | 'INFLUENCER';

/** Present when the brand completed a demo payment for this collaboration (business API only). */
export interface CollaborationPaymentSummary {
  id: number;
  amount: string;
  currency: string;
  provider: string;
  reference: string;
  paid_at: string;
  status: 'HELD' | 'RELEASED';
  platform_fee_rate: string;
  platform_fee_amount: string;
  influencer_payout_amount: string;
  released_at: string | null;
}

export interface CollaborationRequest {
  id: number;
  business: number;
  business_name: string;
  business_industry: string;
  influencer: number;
  influencer_display: Partial<InfluencerProfile> & { display_name?: string };
  status: CollaborationStatus;
  message: string;
  campaign_description: string;
  budget_offer: number | null;
  negotiation_pending_with: NegotiationPendingWith;
  business_offer_count: number;
  influencer_counter_count: number;
  response_message: string;
  /** Brand-only; omitted or null for influencer-facing responses */
  payment?: CollaborationPaymentSummary | null;
  /** True once the brand has completed the demo payment (identities unlock). */
  is_paid: boolean;
  /** True when current viewer has unlocked counterpart identity. */
  identity_revealed_for_viewer: boolean;
  business_marked_complete: boolean;
  influencer_marked_complete: boolean;
  completed_at: string | null;
  rating_by_business?: number | null;
  rating_by_influencer?: number | null;
  counterpart_average_rating?: number | null;
  counterpart_rating_count?: number;
  created_at: string;
  updated_at: string;
}

/** Brand-side transaction history row (demo payments). */
export interface BrandTransaction {
  id: number;
  collaboration_id: number;
  amount: string;
  currency: string;
  provider: string;
  reference: string;
  creator_label: string;
  status: 'HELD' | 'RELEASED';
  platform_fee_amount: string;
  influencer_payout_amount: string;
  released_at: string | null;
  created_at: string;
}

export interface CreateCollaborationRequest {
  influencer: number;
  message: string;
  campaign_description: string;
  budget_offer: number;
}

/** accept / reject / counter — include counter_price when action is counter */
export interface CollaborationAction {
  action: 'accept' | 'reject' | 'counter';
  counter_price?: number;
  response_message?: string;
}
