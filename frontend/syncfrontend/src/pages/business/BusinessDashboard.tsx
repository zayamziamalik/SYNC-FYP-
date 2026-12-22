import { useEffect, useState, useCallback, useMemo, type FormEvent } from 'react';
import {
  Building2,
  Search,
  Users,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  History,
  DollarSign,
  Target,
  BarChart3,
  Eye,
  Activity,
  Handshake,
  Save,
  MessageSquare,
  MapPin,
  Wallet,
  Loader2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Modal } from '../../components/ui/Modal';
import { AccountSettingsPanel } from '../../components/profile/AccountSettingsPanel';
import { CollabFilterBar } from '../../components/collaboration/CollabFilterBar';
import { MarkCompleteRatingModal } from '../../components/collaboration/MarkCompleteRatingModal';
import { RatingInline } from '../../components/collaboration/RatingInline';
import { filterCollaborations, type CollabListFilter } from '../../utils/collabFilters';
import { businessService } from '../../services/business';
import { collaborationService } from '../../services/collaboration';
import { handleApiError } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { authService } from '../../services/auth';
import type { BusinessProfile, MatchingResponse, InfluencerMatch, BusinessSearch } from '../../types/business';
import type { CreditTransaction } from '../../types/user';
import { CREDIT_PLANS } from '../../utils/creditPlans';
import type {
  CollaborationAction,
  CollaborationRequest,
  BrandTransaction,
} from '../../types/collaboration';

function formatNumber(n?: number | null): string {
  if (n == null || Number.isNaN(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

const PLATFORM_FEE_RATE = 0.1;

function calculateCreatorPayout(amount: number): number {
  return amount * (1 - PLATFORM_FEE_RATE);
}

/** Target audience geography for Find Creators (not company HQ). */
const TARGET_AUDIENCE_COUNTRIES = ['Pakistan'] as const;
const TARGET_AUDIENCE_CITIES = [
  'Karachi',
  'Rawalpindi',
  'Hyderabad',
  'Lahore',
  'Islamabad',
  'Peshawar',
  'Quetta',
] as const;

function toggleAudienceItem(list: string[], item: string, checked: boolean): string[] {
  if (checked) {
    return list.includes(item) ? list : [...list, item];
  }
  return list.filter((x) => x !== item);
}

type RevealConfirmState =
  | { kind: 'collab'; collab: CollaborationRequest }
  | { kind: 'match'; influencerId: number }
  | null;

export default function BusinessDashboard() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [collabs, setCollabs] = useState<CollaborationRequest[]>([]);
  const [history, setHistory] = useState<BusinessSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    company_name: '',
    industry: '',
    company_description: '',
    company_website: '',
    contact_email: '',
    contact_phone: '',
    country: '',
    city: '',
    typical_budget_min: '',
    typical_budget_max: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  // Match state
  const [matchForm, setMatchForm] = useState({
    business_description: '',
    budget_min: '',
    budget_max: '',
    audience_countries: [] as string[],
    audience_cities: [] as string[],
  });
  const [matching, setMatching] = useState(false);
  const [matchResults, setMatchResults] = useState<MatchingResponse | null>(null);
  const [revealMatchLoadingId, setRevealMatchLoadingId] = useState<number | null>(null);

  // Collab request modal
  const [collabModal, setCollabModal] = useState<InfluencerMatch | null>(null);
  const [collabForm, setCollabForm] = useState({
    message: '',
    campaign_description: '',
    budget_offer: '',
  });
  const [sendingCollab, setSendingCollab] = useState(false);
  const [businessCollabModal, setBusinessCollabModal] = useState<CollaborationRequest | null>(null);
  const [businessCounterPrice, setBusinessCounterPrice] = useState('');
  const [businessResponseMsg, setBusinessResponseMsg] = useState('');
  const [businessRespondLoading, setBusinessRespondLoading] = useState(false);
  const [brandTransactions, setBrandTransactions] = useState<BrandTransaction[]>([]);
  const [paymentConfirmCollab, setPaymentConfirmCollab] = useState<CollaborationRequest | null>(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [cancelConfirmCollab, setCancelConfirmCollab] = useState<CollaborationRequest | null>(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [markCompleteSubmittingId, setMarkCompleteSubmittingId] = useState<number | null>(null);
  const [markCompleteRatingCollab, setMarkCompleteRatingCollab] = useState<CollaborationRequest | null>(
    null,
  );
  const [buyCreditsLoading, setBuyCreditsLoading] = useState(false);
  const [revealLoadingCollabId, setRevealLoadingCollabId] = useState<number | null>(null);
  const [revealConfirm, setRevealConfirm] = useState<RevealConfirmState>(null);
  const [creditHistory, setCreditHistory] = useState<CreditTransaction[]>([]);
  const [collabFilter, setCollabFilter] = useState<CollabListFilter>('all');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 5000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c, h, pay] = await Promise.allSettled([
        businessService.getProfile(),
        collaborationService.getBusinessCollaborations(),
        businessService.getSearchHistory(),
        collaborationService.getBrandPaymentHistory(),
      ]);
      if (p.status === 'fulfilled' && p.value) {
        setProfile(p.value);
        setProfileForm({
          company_name: p.value.company_name || '',
          industry: p.value.industry || '',
          company_description: p.value.company_description || '',
          company_website: p.value.company_website || '',
          contact_email: p.value.contact_email || '',
          contact_phone: p.value.contact_phone || '',
          country: p.value.country || '',
          city: p.value.city || '',
          typical_budget_min: p.value.typical_budget_min?.toString() || '',
          typical_budget_max: p.value.typical_budget_max?.toString() || '',
        });
      }
      if (c.status === 'fulfilled') setCollabs(c.value);
      if (h.status === 'fulfilled') setHistory(h.value);
      if (pay.status === 'fulfilled') setBrandTransactions(pay.value);
    } catch { /* handled per-call */ } finally {
      setLoading(false);
    }
  }, []);

  const loadCreditHistory = useCallback(async () => {
    try {
      const h = await authService.getCreditHistory();
      setCreditHistory(h.results);
    } catch {
      // non-blocking for dashboard
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    if (user?.is_business) loadCreditHistory();
  }, [user, loadCreditHistory]);

  const filteredCollabs = useMemo(
    () => filterCollaborations(collabs, collabFilter),
    [collabs, collabFilter],
  );

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const payload = {
        ...profileForm,
        typical_budget_min: profileForm.typical_budget_min ? Number(profileForm.typical_budget_min) : null,
        typical_budget_max: profileForm.typical_budget_max ? Number(profileForm.typical_budget_max) : null,
      };
      if (profile) {
        const updated = await businessService.updateProfile(profile.id, payload);
        setProfile(updated);
        showToast('Profile updated successfully.');
      } else {
        const created = await businessService.createProfile(payload);
        setProfile(created);
        showToast('Profile created successfully.');
      }
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleMatch = async (e: FormEvent) => {
    e.preventDefault();
    setMatching(true);
    setMatchResults(null);
    try {
      const res = await businessService.matchInfluencers({
        business_description: matchForm.business_description,
        budget_min: Number(matchForm.budget_min),
        budget_max: Number(matchForm.budget_max),
        audience_countries: matchForm.audience_countries,
        audience_cities: matchForm.audience_cities,
      });
      setMatchResults(res);
      const h = await businessService.getSearchHistory();
      setHistory(h);
      await refreshUser();
      showToast('Search completed. 1 credit charged for finding creators.');
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setMatching(false);
    }
  };

  const handleSendCollab = async () => {
    if (!collabModal) return;
    if (!profile) {
      showToast('Please create your business profile first (Overview tab).');
      return;
    }
    const price = Number(collabForm.budget_offer);
    if (
      collabForm.budget_offer === '' ||
      Number.isNaN(price) ||
      price <= 0
    ) {
      showToast('Please enter a valid price for this collaboration request.');
      return;
    }
    setSendingCollab(true);
    try {
      await collaborationService.sendCollaborationRequest({
        influencer: collabModal.profile.id,
        message: collabForm.message,
        campaign_description: collabForm.campaign_description,
        budget_offer: price,
      });
      setCollabModal(null);
      setCollabForm({ message: '', campaign_description: '', budget_offer: '' });
      showToast('Collaboration request sent!');
      const c = await collaborationService.getBusinessCollaborations();
      setCollabs(c);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setSendingCollab(false);
    }
  };

  const revealMatchedInfluencer = async (influencerId: number) => {
    setRevealMatchLoadingId(influencerId);
    try {
      const res = await businessService.revealInfluencerIdentity(influencerId);
      setMatchResults((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          matches: prev.matches.map((m) =>
            m.profile.id === influencerId
              ? {
                  ...m,
                  identity_revealed: true,
                  profile: (res.profile as typeof m.profile),
                }
              : m,
          ),
        };
      });
      await refreshUser();
      showToast('Influencer identity revealed.');
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setRevealMatchLoadingId(null);
    }
  };

  const submitBusinessNegotiation = async (action: 'accept' | 'reject' | 'counter') => {
    if (!businessCollabModal) return;
    if (action === 'counter') {
      const n = Number(businessCounterPrice);
      if (!businessCounterPrice.trim() || Number.isNaN(n) || n <= 0) {
        showToast('Enter a valid counter price.');
        return;
      }
      if (businessCollabModal.budget_offer != null && n <= Number(businessCollabModal.budget_offer)) {
        showToast('Counter-offer must be higher than the current offer.');
        return;
      }
    }
    setBusinessRespondLoading(true);
    try {
      const payload: CollaborationAction = {
        action,
        response_message: businessResponseMsg,
        ...(action === 'counter' ? { counter_price: Number(businessCounterPrice) } : {}),
      };
      await collaborationService.respondAsBusiness(businessCollabModal.id, payload);
      setBusinessCollabModal(null);
      setBusinessCounterPrice('');
      setBusinessResponseMsg('');
      showToast(
        action === 'accept'
          ? 'Collaboration accepted!'
          : action === 'reject'
            ? 'Offer declined.'
            : 'Counter-offer sent. Waiting for the creator.',
      );
      const c = await collaborationService.getBusinessCollaborations();
      setCollabs(c);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setBusinessRespondLoading(false);
    }
  };

  const confirmDemoPayment = async () => {
    if (!paymentConfirmCollab) return;
    setPaymentSubmitting(true);
    try {
      await collaborationService.payCollaborationDemo(paymentConfirmCollab.id);
      setPaymentConfirmCollab(null);
      showToast('Demo payment recorded. Agreed amount is locked for this collaboration.');
      const [c, pay] = await Promise.all([
        collaborationService.getBusinessCollaborations(),
        collaborationService.getBrandPaymentHistory(),
      ]);
      setCollabs(c);
      setBrandTransactions(pay);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const markBusinessComplete = async (collabId: number, rating: number) => {
    setMarkCompleteSubmittingId(collabId);
    try {
      await collaborationService.markBusinessCollaborationComplete(collabId, rating);
      setMarkCompleteRatingCollab(null);
      showToast('Marked complete. Waiting for creator/admin release steps.');
      const c = await collaborationService.getBusinessCollaborations();
      setCollabs(c);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setMarkCompleteSubmittingId(null);
    }
  };

  const buyBusinessCredits = async (credits: number) => {
    setBuyCreditsLoading(true);
    try {
      await collaborationService.purchaseBusinessCredits(credits);
      await refreshUser();
      await loadCreditHistory();
      showToast(`Purchased ${credits} credits.`);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setBuyCreditsLoading(false);
    }
  };

  const revealCreatorIdentity = async (collabId: number) => {
    setRevealLoadingCollabId(collabId);
    try {
      const updated = await collaborationService.revealInfluencerIdentityForBusiness(collabId);
      setCollabs((prev) => prev.map((c) => (c.id === collabId ? updated : c)));
      await refreshUser();
      await loadCreditHistory();
      showToast('Creator identity revealed.');
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setRevealLoadingCollabId(null);
    }
  };

  const cancelBusinessRequest = async () => {
    if (!cancelConfirmCollab) return;
    setCancelSubmitting(true);
    try {
      await collaborationService.cancelBusinessCollaboration(cancelConfirmCollab.id);
      setCancelConfirmCollab(null);
      showToast('Request cancelled.');
      const c = await collaborationService.getBusinessCollaborations();
      setCollabs(c);
    } catch (err) {
      showToast(handleApiError(err));
    } finally {
      setCancelSubmitting(false);
    }
  };

  const confirmRevealIdentity = async () => {
    if (!revealConfirm) return;
    try {
      if (revealConfirm.kind === 'collab') {
        await revealCreatorIdentity(revealConfirm.collab.id);
      } else {
        await revealMatchedInfluencer(revealConfirm.influencerId);
      }
    } finally {
      setRevealConfirm(null);
    }
  };

  const revealConfirmLoading =
    revealConfirm?.kind === 'collab'
      ? revealLoadingCollabId === revealConfirm.collab.id
      : revealConfirm?.kind === 'match'
        ? revealMatchLoadingId === revealConfirm.influencerId
        : false;

  if (loading) return <Loading fullScreen text="Loading your dashboard..." />;

  const pendingCount = collabs.filter((c) => c.status === 'PENDING').length;
  const acceptedCount = collabs.filter((c) => c.status === 'ACCEPTED').length;
  const initialOfferAmount = Number(collabForm.budget_offer);
  const isValidInitialOffer =
    collabForm.budget_offer.trim() !== '' &&
    !Number.isNaN(initialOfferAmount) &&
    initialOfferAmount > 0;
  const initialOfferPayout = isValidInitialOffer
    ? calculateCreatorPayout(initialOfferAmount)
    : null;
  const paymentGrossAmount = paymentConfirmCollab?.budget_offer != null
    ? Number(paymentConfirmCollab.budget_offer)
    : null;
  const paymentCreatorPayout = paymentGrossAmount != null
    ? calculateCreatorPayout(paymentGrossAmount)
    : null;

  return (
    <DashboardLayout defaultTab="overview">
      {(activeTab) => (
        <>
          {/* Toast */}
          {toast && (
            <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg bg-white border border-gray-200 text-sm text-gray-700 shadow-lg">
              {toast}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">
                  {profile ? `Welcome, ${profile.company_name}` : 'Set Up Your Business'}
                </h1>
                <p className="text-sm text-zinc-500 mt-1">
                  {profile
                    ? 'Your business dashboard overview'
                    : 'Complete your profile to start finding creators'}
                </p>
              </div>

              {/* Quick stats */}
              {profile && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    label="Total Searches"
                    value={history.length}
                    icon={<Search className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Pending Requests"
                    value={pendingCount}
                    icon={<Clock className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Active Collabs"
                    value={acceptedCount}
                    icon={<Handshake className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Budget Range"
                    value={
                      profile.typical_budget_min && profile.typical_budget_max
                        ? `$${formatNumber(profile.typical_budget_min)} - $${formatNumber(profile.typical_budget_max)}`
                        : 'Not set'
                    }
                    icon={<DollarSign className="h-5 w-5" />}
                  />
                </div>
              )}

              {/* Profile form */}
              <Card>
                <CardHeader>
                  <CardTitle>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-brand-400" />
                      Business Profile
                    </div>
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleProfileSave} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input
                      label="Company Name"
                      placeholder="Acme Inc."
                      value={profileForm.company_name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, company_name: e.target.value })
                      }
                      required
                    />
                    <Input
                      label="Industry"
                      placeholder="e.g. Fashion, Tech, Food"
                      value={profileForm.industry}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, industry: e.target.value })
                      }
                    />
                  </div>
                  <Textarea
                    label="Company Description"
                    placeholder="Tell creators about your brand, products, and mission..."
                    rows={3}
                    value={profileForm.company_description}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, company_description: e.target.value })
                    }
                  />
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input
                      label="Website"
                      type="url"
                      placeholder="https://example.com"
                      value={profileForm.company_website}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, company_website: e.target.value })
                      }
                    />
                    <Input
                      label="Contact Email"
                      type="email"
                      placeholder="hello@example.com"
                      value={profileForm.contact_email}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, contact_email: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input
                      label="Country"
                      placeholder="United States"
                      value={profileForm.country}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, country: e.target.value })
                      }
                    />
                    <Input
                      label="City"
                      placeholder="New York"
                      value={profileForm.city}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, city: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input
                      label="Typical Budget (Min)"
                      type="number"
                      placeholder="1000"
                      value={profileForm.typical_budget_min}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, typical_budget_min: e.target.value })
                      }
                    />
                    <Input
                      label="Typical Budget (Max)"
                      type="number"
                      placeholder="10000"
                      value={profileForm.typical_budget_max}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, typical_budget_max: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      loading={profileSaving}
                      icon={<Save className="h-4 w-4" />}
                    >
                      {profile ? 'Update Profile' : 'Create Profile'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}

          {/* FIND CREATORS TAB */}
          {activeTab === 'find' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">
                  Find Creators
                </h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Describe your campaign and our AI will find the perfect matches
                </p>
              </div>

              {/* Search form */}
              <Card>
                <CardHeader>
                  <CardTitle>AI-Powered Search</CardTitle>
                </CardHeader>
                <div className="mb-4 rounded-lg border border-surface-300 bg-surface-50 p-3">
                  <p className="text-sm text-zinc-300">
                    Credits balance: <span className="font-semibold text-brand-400">{user?.credit_balance ?? 0}</span>
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Each Find Creators search charges 1 credit.
                  </p>
                </div>
                <form onSubmit={handleMatch} className="space-y-4">
                  <Textarea
                    label="Campaign Description"
                    placeholder="Describe your campaign, target audience, goals, and the type of creator you're looking for..."
                    rows={4}
                    value={matchForm.business_description}
                    onChange={(e) =>
                      setMatchForm({ ...matchForm, business_description: e.target.value })
                    }
                    required
                  />
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input
                      label="Budget Minimum ($)"
                      type="number"
                      placeholder="1000"
                      icon={<DollarSign className="h-4 w-4" />}
                      value={matchForm.budget_min}
                      onChange={(e) =>
                        setMatchForm({ ...matchForm, budget_min: e.target.value })
                      }
                      required
                    />
                    <Input
                      label="Budget Maximum ($)"
                      type="number"
                      placeholder="5000"
                      icon={<DollarSign className="h-4 w-4" />}
                      value={matchForm.budget_max}
                      onChange={(e) =>
                        setMatchForm({ ...matchForm, budget_max: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="rounded-lg border border-surface-300 bg-surface-50/50 p-4 space-y-3">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-brand-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-zinc-200">
                          Target audience locations
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Optional. We match these to each creator&apos;s audience geography (not your company address).
                        </p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 mb-2">Countries</p>
                      <div className="flex flex-wrap gap-3">
                        {TARGET_AUDIENCE_COUNTRIES.map((c) => (
                          <label
                            key={c}
                            className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              className="rounded border-surface-400 text-brand-500 focus:ring-brand-500"
                              checked={matchForm.audience_countries.includes(c)}
                              onChange={(e) =>
                                setMatchForm({
                                  ...matchForm,
                                  audience_countries: toggleAudienceItem(
                                    matchForm.audience_countries,
                                    c,
                                    e.target.checked
                                  ),
                                })
                              }
                            />
                            {c}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 mb-2">Cities</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {TARGET_AUDIENCE_CITIES.map((c) => (
                          <label
                            key={c}
                            className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              className="rounded border-surface-400 text-brand-500 focus:ring-brand-500"
                              checked={matchForm.audience_cities.includes(c)}
                              onChange={(e) =>
                                setMatchForm({
                                  ...matchForm,
                                  audience_cities: toggleAudienceItem(
                                    matchForm.audience_cities,
                                    c,
                                    e.target.checked
                                  ),
                                })
                              }
                            />
                            {c}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    loading={matching}
                    icon={<Search className="h-4 w-4" />}
                  >
                    {matching ? 'Analyzing...' : 'Find Matching Creators'}
                  </Button>
                </form>
              </Card>

              {/* Match results */}
              {matchResults && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-zinc-100">
                      {matchResults.matches.length} Creators Found
                    </h2>
                    {matchResults.business_requirements.top_niche && (
                      <Badge variant="purple">
                        <Target className="h-3 w-3 mr-1" />
                        Best niche: {matchResults.business_requirements.top_niche}
                      </Badge>
                    )}
                  </div>

                  <div className="grid gap-4">
                    {matchResults.matches.map((match) => (
                      <InfluencerMatchCard
                        key={match.profile.id}
                        match={match}
                        onRequestCollab={() => {
                          setCollabModal(match);
                          setCollabForm({
                            message: '',
                            campaign_description: matchForm.business_description,
                            budget_offer: matchForm.budget_max,
                          });
                        }}
                        hasPending={collabs.some(
                          (c) =>
                            c.influencer === match.profile.id &&
                            c.status === 'PENDING',
                        )}
                        onRevealClick={() =>
                          setRevealConfirm({ kind: 'match', influencerId: match.profile.id })
                        }
                        revealLoading={revealMatchLoadingId === match.profile.id}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COLLABORATIONS TAB */}
          {activeTab === 'collaborations' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">
                  Collaborations
                </h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Track your collaboration requests
                </p>
              </div>

              {collabs.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Handshake className="h-8 w-8" />}
                    title="No Collaborations Yet"
                    description="Find creators and send collaboration requests to get started."
                  />
                </Card>
              ) : (
                <div className="space-y-4">
                  <CollabFilterBar
                    collaborations={collabs}
                    value={collabFilter}
                    onChange={setCollabFilter}
                  />
                  {filteredCollabs.length === 0 ? (
                    <Card>
                      <EmptyState
                        icon={<Handshake className="h-8 w-8" />}
                        title="Nothing in this category"
                        description="Try another filter, or choose All to see every collaboration."
                      />
                    </Card>
                  ) : null}
                  {filteredCollabs.map((c) => (
                    <Card key={c.id} hover className="!p-0">
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className="font-semibold text-zinc-100">
                                {c.influencer_display?.display_name ??
                                  c.influencer_display?.instagram_handle ??
                                  `Creator #${c.influencer}`}
                              </h3>
                              {!c.identity_revealed_for_viewer &&
                                !c.is_paid &&
                                (c.status === 'PENDING' || c.status === 'ACCEPTED') && (
                                <button
                                  type="button"
                                  onClick={() => setRevealConfirm({ kind: 'collab', collab: c })}
                                  disabled={revealLoadingCollabId === c.id}
                                  title="Reveal creator identity (1 credit)"
                                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-surface-50 hover:text-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
                                  aria-label="Reveal creator identity (1 credit)"
                                >
                                  {revealLoadingCollabId === c.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </button>
                              )}
                              <Badge
                                variant={
                                  c.status === 'ACCEPTED'
                                    ? 'success'
                                    : c.status === 'REJECTED'
                                      ? 'danger'
                                      : 'warning'
                                }
                              >
                                {c.status === 'PENDING' && <Clock className="h-3 w-3 mr-1" />}
                                {c.status === 'ACCEPTED' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                {c.status === 'REJECTED' && <XCircle className="h-3 w-3 mr-1" />}
                                {c.status === 'CANCELLED' && <XCircle className="h-3 w-3 mr-1" />}
                                {c.status}
                              </Badge>
                            </div>
                            {c.budget_offer != null && (
                              <p className="text-sm text-zinc-500">
                                {c.status === 'ACCEPTED'
                                  ? `Agreed amount: $${Number(c.budget_offer).toLocaleString()}`
                                  : `Current offer: $${Number(c.budget_offer).toLocaleString()}`}
                              </p>
                            )}
                            <div className="mt-2 space-y-1">
                              <RatingInline
                                label="Creator rating"
                                average={c.counterpart_average_rating ?? null}
                                count={c.counterpart_rating_count ?? 0}
                              />
                              {c.rating_by_business != null && (
                                <p className="text-xs text-zinc-500">
                                  Your rating for this collab: {c.rating_by_business}/5
                                </p>
                              )}
                              {c.rating_by_influencer != null && (
                                <p className="text-xs text-zinc-500">
                                  Creator&apos;s rating of your brand: {c.rating_by_influencer}/5
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-zinc-600">
                            {new Date(c.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        {c.message && (
                          <p className="text-sm text-zinc-400 mb-2">
                            {c.message}
                          </p>
                        )}

                        {/* Reveal full profile on acceptance */}
                        {c.payment && c.influencer_display?.instagram_handle && (
                          <div className="mt-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                            <p className="text-xs text-emerald-400 font-medium mb-2">
                              Creator identity unlocked (payment completed)
                            </p>
                            <p className="text-sm text-zinc-200">
                              <span className="font-semibold">
                                @{c.influencer_display.instagram_handle}
                              </span>
                              {' — '}
                              {c.influencer_display.user && typeof c.influencer_display.user === 'object' && 'first_name' in c.influencer_display.user
                                ? `${c.influencer_display.user.first_name} ${c.influencer_display.user.last_name}`
                                : ''}
                            </p>
                          </div>
                        )}
                        {c.response_message && (
                          <div className="mt-3 p-3 rounded-lg bg-surface-50 border border-surface-300">
                            <p className="text-xs text-zinc-500 mb-1">Latest note</p>
                            <p className="text-sm text-zinc-300">{c.response_message}</p>
                          </div>
                        )}

                        {c.status === 'PENDING' && c.negotiation_pending_with === 'BUSINESS' && (
                          <div className="mt-3">
                            <Button
                              size="sm"
                              onClick={() => setBusinessCollabModal(c)}
                            >
                              Respond to offer
                            </Button>
                          </div>
                        )}
                        {c.status === 'PENDING' && c.negotiation_pending_with === 'INFLUENCER' && (
                          <p className="mt-3 text-xs text-zinc-600">
                            Waiting for creator to respond
                          </p>
                        )}

                        {c.status === 'ACCEPTED' && c.budget_offer != null && (
                          <div className="mt-3 pt-3 border-t border-surface-300">
                            {c.payment ? (
                              <div className="space-y-2 text-sm">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge variant={c.payment.status === 'RELEASED' ? 'success' : 'warning'}>
                                    <Wallet className="h-3 w-3 mr-1" />
                                    {c.payment.status === 'RELEASED' ? 'Released to creator' : 'Held by platform'}
                                  </Badge>
                                  <span className="text-zinc-400">
                                    {c.payment.reference} · $
                                    {Number(c.payment.amount).toLocaleString()}{' '}
                                    {c.payment.currency}
                                  </span>
                                </div>
                                <p className="text-xs text-zinc-500">
                                  Fee: ${Number(c.payment.platform_fee_amount).toLocaleString()} · Payout: $
                                  {Number(c.payment.influencer_payout_amount).toLocaleString()}
                                  {c.payment.released_at
                                    ? ` · Released ${new Date(c.payment.released_at).toLocaleString()}`
                                    : ''}
                                </p>
                                {!c.business_marked_complete ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    loading={markCompleteSubmittingId === c.id}
                                    onClick={() => setMarkCompleteRatingCollab(c)}
                                  >
                                    Mark collaboration complete
                                  </Button>
                                ) : (
                                  <p className="text-xs text-zinc-500">
                                    You marked complete.
                                    {c.influencer_marked_complete
                                      ? ' Creator also marked complete. Admin can release payout.'
                                      : ' Waiting for creator to mark complete.'}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <p className="text-xs text-zinc-600">
                                  Lock in the agreed price with a demo payment (no real charges).
                                </p>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  icon={<Wallet className="h-4 w-4" />}
                                  onClick={() => setPaymentConfirmCollab(c)}
                                >
                                  Pay agreed amount (demo)
                                </Button>
                              </div>
                            )}
                          </div>
                        )}

                        {!c.is_paid && (c.status === 'PENDING' || c.status === 'ACCEPTED') && (
                          <div className="mt-3">
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setCancelConfirmCollab(c)}
                            >
                              Cancel request
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS — brand transaction history (demo) */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">Payments</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Demo transactions for accepted collaborations. Influencer-side ledger comes later.
                </p>
              </div>

              {brandTransactions.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Wallet className="h-8 w-8" />}
                    title="No payments yet"
                    description="When you complete a demo payment on an accepted collaboration, it will appear here."
                  />
                </Card>
              ) : (
                <Card className="overflow-hidden !p-0">
                  <div className="divide-y divide-surface-300">
                    {brandTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-zinc-200">{tx.creator_label}</p>
                          <p className="text-xs text-zinc-600 mt-0.5 font-mono">{tx.reference}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-emerald-400">
                            ${Number(tx.amount).toLocaleString()} {tx.currency}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {tx.status === 'RELEASED'
                              ? `Released · Net $${Number(tx.influencer_payout_amount).toLocaleString()}`
                              : `Held · Net $${Number(tx.influencer_payout_amount).toLocaleString()}`}
                          </p>
                          <p className="text-xs text-zinc-600">
                            {tx.provider} ·{' '}
                            {new Date(tx.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* SEARCH HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">
                  Search History
                </h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Your past creator searches
                </p>
              </div>

              {history.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<History className="h-8 w-8" />}
                    title="No Searches Yet"
                    description="Your past searches will appear here once you start finding creators."
                  />
                </Card>
              ) : (
                <div className="space-y-3">
                  {history.map((s) => (
                    <Card key={s.id} hover>
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0 mr-4">
                          <p className="text-sm text-zinc-200 line-clamp-2 mb-2">
                            {s.business_description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-zinc-500">
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              ${s.budget_min} — ${s.budget_max}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {s.matches_count} matches
                            </span>
                          </div>
                          {(s.audience_countries?.length || s.audience_cities?.length) ? (
                            <p className="text-xs text-zinc-600 mt-2 flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span>
                                Audience:
                                {[...(s.audience_countries ?? []), ...(s.audience_cities ?? [])].join(', ')}
                              </span>
                            </p>
                          ) : null}
                        </div>
                        <span className="text-xs text-zinc-600 whitespace-nowrap">
                          {new Date(s.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CREDITS TAB */}
          {activeTab === 'credits' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">Credits</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Buy credits and review reveal spend history.
                </p>
              </div>
              <Card>
                <div className="space-y-4">
                  <p className="text-sm text-zinc-300">
                    Current balance: <span className="font-semibold text-brand-400">{user?.credit_balance ?? 0}</span>
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:items-stretch">
                    {CREDIT_PLANS.map((plan) => (
                      <div
                        key={plan.id}
                        className={`flex h-full min-h-0 flex-col rounded-xl border p-4 ${
                          plan.popular
                            ? 'border-brand-500/40 bg-brand-950/20'
                            : 'border-surface-300 bg-surface-50'
                        }`}
                      >
                        <div className="flex shrink-0 items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-zinc-100">{plan.title}</p>
                          {plan.popular ? (
                            <Badge variant="purple">Popular</Badge>
                          ) : (
                            <span className="w-[4.5rem] shrink-0" aria-hidden />
                          )}
                        </div>
                        <p className="mt-1 min-h-[3.75rem] text-xs leading-relaxed text-zinc-500">
                          {plan.description}
                        </p>
                        <div className="mt-auto flex w-full flex-col gap-3 pt-4">
                          <div>
                            <p className="text-2xl font-bold text-zinc-100">{plan.credits} credits</p>
                            <div className="mt-2">
                              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                                Demo payment
                              </p>
                              <p className="text-xl font-bold tabular-nums text-brand-400">
                                ${plan.demoPriceUsd}
                              </p>
                            </div>
                          </div>
                          <Button
                            className="w-full"
                            size="sm"
                            loading={buyCreditsLoading}
                            onClick={() => buyBusinessCredits(plan.credits)}
                          >
                            Buy with demo payment
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
              <Card className="overflow-x-auto !p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-300 text-left text-xs text-zinc-500 uppercase">
                      <th className="p-3">When</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Credits</th>
                      <th className="p-3">Balance After</th>
                      <th className="p-3">Collab</th>
                      <th className="p-3">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creditHistory.map((row) => (
                      <tr key={row.id} className="border-b border-surface-300/80">
                        <td className="p-3 text-xs text-zinc-500 whitespace-nowrap">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <Badge variant={row.kind === 'PURCHASE' ? 'success' : 'warning'}>
                            {row.kind}
                          </Badge>
                        </td>
                        <td className="p-3 text-zinc-300">{row.credits > 0 ? `+${row.credits}` : row.credits}</td>
                        <td className="p-3 text-zinc-200">{row.balance_after}</td>
                        <td className="p-3 text-zinc-500">{row.collaboration_id ? `#${row.collaboration_id}` : '—'}</td>
                        <td className="p-3 text-zinc-400">{row.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {creditHistory.length === 0 && (
                  <p className="p-4 text-sm text-zinc-500">No credit transactions yet.</p>
                )}
              </Card>
            </div>
          )}

          {/* PROFILE TAB — account email / name / password (separate from company profile on Overview) */}
          {activeTab === 'profile' && (
            <AccountSettingsPanel onToast={showToast} />
          )}

          {/* Send collab modal */}
          <Modal
            open={!!collabModal}
            onClose={() => setCollabModal(null)}
            title="Send Collaboration Request"
          >
            {collabModal && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-surface-50 border border-surface-300">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-zinc-200">
                      {collabModal.profile.display_name}
                    </span>
                    <Badge variant="purple">
                      {(collabModal.match_score * 100).toFixed(0)}% match
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs text-zinc-500">
                    <div>
                      <p className="text-zinc-400 font-medium">Followers</p>
                      <p>{formatNumber(collabModal.profile.followers_count)}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 font-medium">Engagement</p>
                      <p>{collabModal.profile.engagement_rate_percent?.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 font-medium">Niche</p>
                      <p>{collabModal.profile.ai_predicted_niche}</p>
                    </div>
                  </div>
                </div>

                <Textarea
                  label="Message to Creator"
                  placeholder="Introduce your brand and explain why this would be a great collaboration..."
                  rows={3}
                  value={collabForm.message}
                  onChange={(e) =>
                    setCollabForm({ ...collabForm, message: e.target.value })
                  }
                />
                <Textarea
                  label="Campaign Description"
                  placeholder="Describe the campaign, deliverables, and timeline..."
                  rows={3}
                  value={collabForm.campaign_description}
                  onChange={(e) =>
                    setCollabForm({ ...collabForm, campaign_description: e.target.value })
                  }
                />
                <Input
                  label="Your price offer ($)"
                  type="number"
                  placeholder="3000"
                  required
                  icon={<DollarSign className="h-4 w-4" />}
                  value={collabForm.budget_offer}
                  onChange={(e) =>
                    setCollabForm({ ...collabForm, budget_offer: e.target.value })
                  }
                />
                {isValidInitialOffer && (
                  <div className="p-3 rounded-lg bg-surface-50 border border-surface-300">
                    <p className="text-sm text-zinc-300">
                      Influencer will get:{' '}
                      <span className="font-semibold text-emerald-400">
                        ${initialOfferPayout?.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">Platform fee: 10%</p>
                  </div>
                )}
                <p className="text-xs text-zinc-600">
                  A price is required. The creator can accept, decline, or counter (each side may
                  propose a price up to two times).
                </p>

                <Button
                  className="w-full"
                  loading={sendingCollab}
                  onClick={handleSendCollab}
                  icon={<Send className="h-4 w-4" />}
                >
                  Send Request
                </Button>
              </div>
            )}
          </Modal>

          <Modal
            open={!!businessCollabModal}
            onClose={() => {
              setBusinessCollabModal(null);
              setBusinessCounterPrice('');
              setBusinessResponseMsg('');
            }}
            title="Respond to creator"
          >
            {businessCollabModal && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-zinc-400 mb-1">Creator</p>
                  <p className="text-zinc-100 font-medium">
                    {businessCollabModal.influencer_display?.display_name ??
                      businessCollabModal.influencer_display?.instagram_handle ??
                      `Creator #${businessCollabModal.influencer}`}
                  </p>
                </div>
                {businessCollabModal.budget_offer != null && (
                  <div>
                    <p className="text-sm text-zinc-400 mb-1">Current offer</p>
                    <p className="text-lg font-semibold text-emerald-400">
                      ${Number(businessCollabModal.budget_offer).toLocaleString()}
                    </p>
                    {businessCollabModal.business_offer_count >= 2 && (
                      <p className="text-xs text-zinc-600 mt-2">
                        You have used both of your price offers. You can only accept or decline.
                      </p>
                    )}
                  </div>
                )}
                <Textarea
                  label="Message (optional)"
                  placeholder="Add a note for the creator..."
                  rows={2}
                  value={businessResponseMsg}
                  onChange={(e) => setBusinessResponseMsg(e.target.value)}
                />
                {businessCollabModal.business_offer_count < 2 && (
                  <div className="space-y-1">
                    <Input
                      label="Your counter price ($)"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="e.g. 3800"
                      value={businessCounterPrice}
                      onChange={(e) => setBusinessCounterPrice(e.target.value)}
                      icon={<DollarSign className="h-4 w-4" />}
                    />
                    {businessCollabModal.budget_offer != null && (
                      <p className="text-xs text-zinc-600">
                        Must be greater than current offer (${Number(businessCollabModal.budget_offer).toLocaleString()}).
                      </p>
                    )}
                  </div>
                )}
                <div className="flex flex-col gap-3 pt-2">
                  <div className="flex gap-3">
                    <Button
                      className="flex-1"
                      loading={businessRespondLoading}
                      onClick={() => submitBusinessNegotiation('accept')}
                      icon={<CheckCircle2 className="h-4 w-4" />}
                    >
                      Accept
                    </Button>
                    <Button
                      className="flex-1"
                      variant="danger"
                      loading={businessRespondLoading}
                      onClick={() => submitBusinessNegotiation('reject')}
                      icon={<XCircle className="h-4 w-4" />}
                    >
                      Decline
                    </Button>
                  </div>
                  {businessCollabModal.business_offer_count < 2 && (
                    <Button
                      className="w-full"
                      variant="outline"
                      loading={businessRespondLoading}
                      onClick={() => submitBusinessNegotiation('counter')}
                      icon={<DollarSign className="h-4 w-4" />}
                    >
                      Send counter-offer
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Modal>

          <Modal
            open={!!paymentConfirmCollab}
            onClose={() => !paymentSubmitting && setPaymentConfirmCollab(null)}
            title="Demo payment"
          >
            {paymentConfirmCollab && paymentConfirmCollab.budget_offer != null && (
              <div className="space-y-4">
                <p className="text-sm text-zinc-400">
                  This records a <strong className="text-zinc-300">demo</strong> payment only — no
                  card or bank charge. It locks the agreed amount for this collaboration in your
                  brand payment history.
                </p>
                <div className="p-4 rounded-lg bg-surface-50 border border-surface-300 space-y-1">
                  <p className="text-xs text-zinc-500">Amount to lock in</p>
                  <p className="text-2xl font-semibold text-emerald-400">
                    ${Number(paymentConfirmCollab.budget_offer).toLocaleString()} USD
                  </p>
                  <p className="text-sm text-zinc-300 pt-2">
                    Influencer will get:{' '}
                    <span className="font-semibold text-emerald-400">
                      ${paymentCreatorPayout?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      USD
                    </span>
                  </p>
                  <p className="text-xs text-zinc-600">
                    Platform fee: 10%
                  </p>
                  <p className="text-xs text-zinc-600 pt-2">
                    Creator:{' '}
                    {paymentConfirmCollab.influencer_display?.display_name ??
                      paymentConfirmCollab.influencer_display?.instagram_handle ??
                      `#${paymentConfirmCollab.influencer}`}
                  </p>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button
                    className="flex-1"
                    variant="outline"
                    disabled={paymentSubmitting}
                    onClick={() => setPaymentConfirmCollab(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    loading={paymentSubmitting}
                    icon={<Wallet className="h-4 w-4" />}
                    onClick={() => confirmDemoPayment()}
                  >
                    Confirm demo payment
                  </Button>
                </div>
              </div>
            )}
          </Modal>

          <Modal
            open={!!cancelConfirmCollab}
            onClose={() => !cancelSubmitting && setCancelConfirmCollab(null)}
            title="Cancel collaboration request"
          >
            {cancelConfirmCollab && (
              <div className="space-y-4">
                <p className="text-sm text-gray-700">
                  Are you sure you want to cancel this request? This is only allowed before a demo
                  payment. The creator will see the collaboration as cancelled.
                </p>
                <p className="text-xs text-gray-600">
                  Creator:{' '}
                  {cancelConfirmCollab.influencer_display?.display_name ??
                    cancelConfirmCollab.influencer_display?.instagram_handle ??
                    `#${cancelConfirmCollab.influencer}`}
                </p>
                <div className="flex gap-3 pt-2">
                  <Button
                    className="flex-1"
                    variant="outline"
                    disabled={cancelSubmitting}
                    onClick={() => setCancelConfirmCollab(null)}
                  >
                    Keep request
                  </Button>
                  <Button
                    className="flex-1"
                    variant="danger"
                    loading={cancelSubmitting}
                    onClick={() => void cancelBusinessRequest()}
                  >
                    Yes, cancel
                  </Button>
                </div>
              </div>
            )}
          </Modal>

          <Modal
            open={revealConfirm != null}
            onClose={() => {
              if (!revealConfirmLoading) setRevealConfirm(null);
            }}
            title="Reveal creator identity?"
          >
            {revealConfirm && (
              <div className="space-y-4">
                <p className="text-sm text-gray-700">
                  Are you sure? This will spend{' '}
                  <span className="font-semibold text-gray-900">1 credit</span>{' '}
                  to reveal this creator&apos;s identity
                  {revealConfirm.kind === 'collab' ? ' for this collaboration' : ' in search results'}.
                </p>
                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    variant="outline"
                    type="button"
                    disabled={revealConfirmLoading}
                    onClick={() => setRevealConfirm(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    loading={revealConfirmLoading}
                    onClick={() => void confirmRevealIdentity()}
                  >
                    Yes, reveal
                  </Button>
                </div>
              </div>
            )}
          </Modal>

          <MarkCompleteRatingModal
            open={!!markCompleteRatingCollab}
            onClose={() => {
              if (markCompleteSubmittingId === null) setMarkCompleteRatingCollab(null);
            }}
            counterpartRole="creator"
            counterpartLabel={
              markCompleteRatingCollab
                ? (markCompleteRatingCollab.influencer_display?.display_name ??
                    markCompleteRatingCollab.influencer_display?.instagram_handle ??
                    `#${markCompleteRatingCollab.influencer}`)
                : ''
            }
            loading={
              markCompleteRatingCollab != null &&
              markCompleteSubmittingId === markCompleteRatingCollab.id
            }
            onConfirm={(rating) => {
              if (!markCompleteRatingCollab) return;
              void markBusinessComplete(markCompleteRatingCollab.id, rating);
            }}
          />
        </>
      )}
    </DashboardLayout>
  );
}

/* ---------- Influencer Match Card ---------- */

function InfluencerMatchCard({
  match,
  onRequestCollab,
  hasPending,
  onRevealClick,
  revealLoading,
}: {
  match: InfluencerMatch;
  onRequestCollab: () => void;
  hasPending: boolean;
  onRevealClick: () => void;
  revealLoading: boolean;
}) {
  const p = match.profile;
  return (
    <Card hover className="!p-0">
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 font-bold">
              {p.display_name?.[0] ?? '#'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-zinc-100">{p.display_name}</h3>
                {!match.identity_revealed && (
                  <button
                    type="button"
                    onClick={onRevealClick}
                    disabled={revealLoading}
                    title="Reveal creator identity (1 credit)"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-surface-50 hover:text-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Reveal creator identity (1 credit)"
                  >
                    {revealLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {p.ai_predicted_niche && (
                  <Badge variant="purple">{p.ai_predicted_niche}</Badge>
                )}
                {p.verification_status && (
                  <Badge variant="success">Connected</Badge>
                )}
              </div>
              <RatingInline
                label="Creator rating"
                average={match.creator_rating_average ?? null}
                count={match.creator_rating_count ?? 0}
                className="mt-2"
              />
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-brand-600">
              {(match.match_score * 100).toFixed(0)}%
            </div>
            <p className="text-xs text-zinc-500">Match Score</p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <MiniStat
            icon={<Users className="h-3.5 w-3.5" />}
            label="Followers"
            value={formatNumber(p.followers_count)}
          />
          <MiniStat
            icon={<Activity className="h-3.5 w-3.5" />}
            label="Engagement"
            value={`${p.engagement_rate_percent?.toFixed(2) ?? 0}%`}
          />
          <MiniStat
            icon={<Eye className="h-3.5 w-3.5" />}
            label="Avg Reach"
            value={formatNumber(p.ave_reach)}
          />
          <MiniStat
            icon={<BarChart3 className="h-3.5 w-3.5" />}
            label="Avg Impressions"
            value={formatNumber(p.ave_impressions)}
          />
        </div>

        {/* Pricing + scores */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-surface-50 border border-surface-300 mb-4">
          <div className="flex items-center gap-4 text-xs">
            <span className="text-zinc-500">
              <span className="text-zinc-300 font-medium">Est. Price: </span>
              {p.estimated_price_min && p.estimated_price_max
                ? `$${formatNumber(p.estimated_price_min)} — $${formatNumber(p.estimated_price_max)}`
                : 'N/A'}
            </span>
            <span className="text-zinc-500">
              Niche: <span className="text-brand-400">{(match.niche_similarity * 100).toFixed(0)}%</span>
            </span>
            <span className="text-zinc-500">
              Budget Fit: <span className="text-emerald-400">{(match.budget_fit * 100).toFixed(0)}%</span>
            </span>
            {match.location_match_score != null && (
              <span className="text-zinc-500">
                Audience geo:{' '}
                <span className="text-sky-400">
                  {(match.location_match_score * 100).toFixed(0)}%
                </span>
              </span>
            )}
          </div>
          {match.price_info?.is_affordable === false && (
            <Badge variant="warning">Above budget</Badge>
          )}
        </div>

        {/* Audience */}
        <div className="flex items-center gap-3 text-xs text-zinc-500 mb-4">
          <span>
            <MessageSquare className="inline h-3 w-3 mr-1" />
            {p.audience_summary_string || `${p.female_audience_percentage?.toFixed(0) ?? '?'}% F / ${p.male_audience_percentage?.toFixed(0) ?? '?'}% M`}
          </span>
        </div>

        <Button
          size="sm"
          onClick={onRequestCollab}
          disabled={hasPending}
          icon={hasPending ? <Clock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
        >
          {hasPending ? 'Request Pending' : 'Request Collaboration'}
        </Button>
      </div>
    </Card>
  );
}

function MiniStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="p-2.5 rounded-lg bg-surface-50">
      <div className="flex items-center gap-1 text-zinc-500 mb-1">
        {icon}
        <span className="text-[11px]">{label}</span>
      </div>
      <p className="text-sm font-semibold text-zinc-200">{value}</p>
    </div>
  );
}
