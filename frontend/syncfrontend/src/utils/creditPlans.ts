export type CreditPlan = {
  id: 'starter' | 'growth' | 'pro';
  title: string;
  credits: number;
  demoPriceUsd: number;
  description: string;
  popular?: boolean;
};

export const CREDIT_PLANS: CreditPlan[] = [
  {
    id: 'starter',
    title: 'Starter',
    credits: 5,
    demoPriceUsd: 5,
    description: 'Good for a few early identity reveals.',
  },
  {
    id: 'growth',
    title: 'Growth',
    credits: 20,
    demoPriceUsd: 18,
    description: 'Best for active collaboration negotiation.',
    popular: true,
  },
  {
    id: 'pro',
    title: 'Pro',
    credits: 50,
    demoPriceUsd: 40,
    description: 'For teams running many parallel deals.',
  },
];
