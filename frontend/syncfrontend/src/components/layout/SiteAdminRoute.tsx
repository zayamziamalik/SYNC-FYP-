import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { siteAdminAuth } from '../../services/siteAdminAuth';

/**
 * Requires a valid site-admin JWT (from /site-admin/auth/login/, env credentials).
 * Independent of Django user accounts.
 */
export function SiteAdminRoute({ children }: { children: ReactNode }) {
  if (!siteAdminAuth.isAuthenticated()) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
