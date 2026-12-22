import api from './api';
import type {
  CollaborationRequest,
  CreateCollaborationRequest,
  CollaborationAction,
  BrandTransaction,
} from '../types/collaboration';

export const collaborationService = {
  async getBusinessCollaborations(): Promise<CollaborationRequest[]> {
    const response = await api.get<CollaborationRequest[] | { results?: CollaborationRequest[] }>('/businesses/collaborations/');
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'results' in data && Array.isArray(data.results)) {
      return data.results;
    }
    return [];
  },

  async sendCollaborationRequest(data: CreateCollaborationRequest): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>('/businesses/collaborations/', data);
    return response.data;
  },

  async purchaseBusinessCredits(credits: number): Promise<{ credit_balance: number }> {
    const response = await api.post<{ credit_balance: number }>('/businesses/credits/purchase/', {
      credits,
    });
    return response.data;
  },

  async purchaseInfluencerCredits(credits: number): Promise<{ credit_balance: number }> {
    const response = await api.post<{ credit_balance: number }>('/influencers/credits/purchase/', {
      credits,
    });
    return response.data;
  },

  async getInfluencerCollaborations(): Promise<CollaborationRequest[]> {
    const response = await api.get<CollaborationRequest[] | { results?: CollaborationRequest[] }>('/influencers/collaborations/');
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'results' in data && Array.isArray(data.results)) {
      return data.results;
    }
    return [];
  },

  async respondToCollaboration(id: number, data: CollaborationAction): Promise<CollaborationRequest> {
    const response = await api.patch<CollaborationRequest>(`/influencers/collaborations/${id}/respond/`, data);
    return response.data;
  },

  async respondAsBusiness(id: number, data: CollaborationAction): Promise<CollaborationRequest> {
    const response = await api.patch<CollaborationRequest>(`/businesses/collaborations/${id}/respond/`, data);
    return response.data;
  },

  async revealInfluencerIdentityForBusiness(collaborationId: number): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/businesses/collaborations/${collaborationId}/reveal-identity/`,
    );
    return response.data;
  },

  async revealBusinessIdentityForInfluencer(collaborationId: number): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/influencers/collaborations/${collaborationId}/reveal-identity/`,
    );
    return response.data;
  },

  async payCollaborationDemo(collaborationId: number): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/businesses/collaborations/${collaborationId}/pay-demo/`,
    );
    return response.data;
  },

  async cancelBusinessCollaboration(
    collaborationId: number,
    response_message?: string,
  ): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/businesses/collaborations/${collaborationId}/cancel/`,
      response_message ? { response_message } : {},
    );
    return response.data;
  },

  async markBusinessCollaborationComplete(
    collaborationId: number,
    rating: number,
  ): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/businesses/collaborations/${collaborationId}/mark-complete/`,
      { rating },
    );
    return response.data;
  },

  async markInfluencerCollaborationComplete(
    collaborationId: number,
    rating: number,
  ): Promise<CollaborationRequest> {
    const response = await api.post<CollaborationRequest>(
      `/influencers/collaborations/${collaborationId}/mark-complete/`,
      { rating },
    );
    return response.data;
  },

  async getBrandPaymentHistory(): Promise<BrandTransaction[]> {
    const response = await api.get<BrandTransaction[] | { results?: BrandTransaction[] }>(
      '/businesses/payments/history/',
    );
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'results' in data && Array.isArray(data.results)) {
      return data.results;
    }
    return [];
  },
};
