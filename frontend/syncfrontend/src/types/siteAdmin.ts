export interface SiteAdminOverview {
  users_total: number;
  users_influencer: number;
  users_business: number;
  users_staff: number;
  collaborations_total: number;
  collaborations_pending: number;
  collaborations_accepted: number;
  payments_count: number;
  payments_total_amount: string;
}

export interface SiteAdminUserRow {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string | null;
  last_login: string | null;
  influencer_profile_id: number | null;
  business_profile_id: number | null;
}

export interface SiteAdminUserUpdatePayload {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  is_active?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
}

export interface SiteAdminPaymentRow {
  id: number;
  collaboration_id: number;
  business_company: string;
  influencer_handle: string;
  amount: string;
  currency: string;
  provider: string;
  demo_reference: string;
  status: 'HELD' | 'RELEASED';
  platform_fee_rate: string;
  platform_fee_amount: string;
  influencer_payout_amount: string;
  released_at: string | null;
  business_marked_complete: boolean;
  influencer_marked_complete: boolean;
  can_release: boolean;
  created_at: string;
}

export interface SiteAdminPaymentSummary {
  current_holdings: string;
  commission_current_holdings: string;
  holdings_to_be_released: string;
  holdings_released: string;
  total_volume_managed: string;
  total_commission_earned: string;
}

export interface SiteAdminCollaborationRow {
  id: number;
  business_name: string;
  influencer_handle: string;
  status: string;
  budget_offer: string | null;
  negotiation_pending_with: string;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
}

export interface Paginated<T> {
  results: T[];
  count: number;
  page: number;
  total_pages: number;
  page_size: number;
}
