import api from './api';
import type {
  Paginated,
  SiteAdminCollaborationRow,
  SiteAdminOverview,
  SiteAdminPaymentRow,
  SiteAdminPaymentSummary,
  SiteAdminUserRow,
  SiteAdminUserUpdatePayload,
} from '../types/siteAdmin';

export const siteAdminService = {
  async getOverview(): Promise<SiteAdminOverview> {
    const response = await api.get<SiteAdminOverview>('/site-admin/overview/');
    return response.data;
  },

  async getUsers(params: {
    page?: number;
    page_size?: number;
    role?: string;
    search?: string;
  }): Promise<Paginated<SiteAdminUserRow>> {
    const response = await api.get<Paginated<SiteAdminUserRow>>('/site-admin/users/', {
      params,
    });
    return response.data;
  },

  async updateUser(id: number, payload: SiteAdminUserUpdatePayload): Promise<SiteAdminUserRow> {
    const response = await api.patch<SiteAdminUserRow>(`/site-admin/users/${id}/`, payload);
    return response.data;
  },

  async deleteUser(id: number): Promise<void> {
    await api.delete(`/site-admin/users/${id}/`);
  },

  async getPayments(params?: {
    page?: number;
    page_size?: number;
    completion?: 'complete' | 'incomplete';
    date_from?: string;
    date_to?: string;
    timezone_offset_minutes?: number;
  }): Promise<
    Paginated<SiteAdminPaymentRow> & { summary: SiteAdminPaymentSummary }
  > {
    const response = await api.get<
      Paginated<SiteAdminPaymentRow> & { summary: SiteAdminPaymentSummary }
    >('/site-admin/payments/', {
      params,
    });
    return response.data;
  },

  async releasePayment(id: number): Promise<SiteAdminPaymentRow> {
    const response = await api.post<SiteAdminPaymentRow>(`/site-admin/payments/${id}/release/`);
    return response.data;
  },

  async getCollaborations(params?: {
    page?: number;
    page_size?: number;
    status?: string;
    paid?: string;
  }): Promise<Paginated<SiteAdminCollaborationRow>> {
    const response = await api.get<Paginated<SiteAdminCollaborationRow>>(
      '/site-admin/collaborations/',
      { params },
    );
    return response.data;
  },
};
