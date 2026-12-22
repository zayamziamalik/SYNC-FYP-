import api from './api';
import type {
  BusinessProfile,
  MatchingRequest,
  MatchingResponse,
  BusinessSearch,
} from '../types/business';

export const businessService = {
  async getProfile(): Promise<BusinessProfile | null> {
    const response = await api.get('/businesses/profiles/');
    const data = response.data;
    // Handle both paginated {results: [...]} and plain array responses
    const list: BusinessProfile[] = Array.isArray(data) ? data : (data?.results ?? []);
    return list.length > 0 ? list[0] : null;
  },

  async createProfile(data: Partial<BusinessProfile>): Promise<BusinessProfile> {
    const response = await api.post<BusinessProfile>('/businesses/profiles/', data);
    return response.data;
  },

  async updateProfile(id: number, data: Partial<BusinessProfile>): Promise<BusinessProfile> {
    const response = await api.patch<BusinessProfile>(`/businesses/profiles/${id}/`, data);
    return response.data;
  },

  async matchInfluencers(request: MatchingRequest): Promise<MatchingResponse> {
    const response = await api.post<MatchingResponse>('/businesses/match/', request);
    const data = response.data as Partial<MatchingResponse> | undefined;
    const safeMatches = Array.isArray(data?.matches)
      ? data.matches.filter((m) => m && m.profile && typeof m.profile.id === 'number')
      : [];
    return {
      matches: safeMatches,
      business_requirements: {
        niche_probabilities: data?.business_requirements?.niche_probabilities ?? {},
        top_niche: data?.business_requirements?.top_niche ?? '',
      },
      search_id: typeof data?.search_id === 'number' ? data.search_id : 0,
    };
  },

  async revealInfluencerIdentity(influencerId: number): Promise<{
    influencer_id: number;
    credit_balance: number;
    already_revealed: boolean;
    profile: unknown;
  }> {
    const response = await api.post<{
      influencer_id: number;
      credit_balance: number;
      already_revealed: boolean;
      profile: unknown;
    }>(
      `/businesses/influencers/${influencerId}/reveal-identity/`,
    );
    return response.data;
  },

  async getSearchHistory(): Promise<BusinessSearch[]> {
    const response = await api.get<BusinessSearch[] | { results?: BusinessSearch[] }>('/businesses/search-history/');
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'results' in data && Array.isArray(data.results)) {
      return data.results;
    }
    return [];
  },
};
