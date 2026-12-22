export type UserRole = 'INFLUENCER' | 'BUSINESS';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_influencer: boolean;
  is_business: boolean;
  /** Present when returned from API (staff / Django admin access) */
  is_staff?: boolean;
  is_superuser?: boolean;
  is_active?: boolean;
  credit_balance?: number;
  date_joined?: string;
  created_at?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  role: UserRole;
}

export interface AuthResponse {
  user: User;
  tokens: {
    access: string;
    refresh: string;
  };
  message?: string;
}

export interface TokenRefreshRequest {
  refresh: string;
}

export interface TokenRefreshResponse {
  access: string;
}

export interface CreditTransaction {
  id: number;
  kind: 'PURCHASE' | 'REVEAL';
  credits: number;
  balance_after: number;
  collaboration_id: number | null;
  note: string;
  created_at: string;
}

export interface CreditHistoryResponse {
  credit_balance: number;
  results: CreditTransaction[];
  count: number;
}

