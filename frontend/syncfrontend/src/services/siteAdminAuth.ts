import api from './api';

const STORAGE_KEY = 'site_admin_token';

export const siteAdminAuth = {
  getToken(): string | null {
    return localStorage.getItem(STORAGE_KEY);
  },

  setToken(token: string): void {
    localStorage.setItem(STORAGE_KEY, token);
  },

  clearToken(): void {
    localStorage.removeItem(STORAGE_KEY);
  },

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  },

  /**
   * Site admin uses env credentials on the server; returns a dedicated JWT in `access`.
   */
  async login(username: string, password: string): Promise<void> {
    const response = await api.post<{ access: string; token_type: string; expires_in_hours: number }>(
      '/site-admin/auth/login/',
      { username, password },
    );
    const data = response.data;
    if (!data?.access) {
      throw new Error('No access token in response');
    }
    siteAdminAuth.setToken(data.access);
  },
};
