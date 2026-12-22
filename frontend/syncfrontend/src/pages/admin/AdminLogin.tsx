import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, ArrowRight } from 'lucide-react';
import { siteAdminAuth } from '../../services/siteAdminAuth';
import { handleApiError } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import logo from '../../assets/logo.png';

/**
 * Credentials are configured on the server only: SITE_ADMIN_USERNAME / SITE_ADMIN_PASSWORD
 * (see project .env). Not tied to Django users or superusers.
 */
export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (siteAdminAuth.isAuthenticated()) {
      navigate('/admin/portal', { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await siteAdminAuth.login(form.username, form.password);
      navigate('/admin/portal', { replace: true });
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-0 flex">
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 bg-surface-50 border-r border-surface-300">
        <div className="max-w-sm">
          <div className="mb-10 flex items-center gap-3">
            <img src={logo} alt="SYNC" className="h-9 w-auto" />
            <Shield className="h-10 w-10 text-brand-500" aria-hidden />
          </div>
          <h1 className="text-3xl font-bold text-zinc-100 mb-4 leading-tight">
            Site administration
          </h1>
          <p className="text-zinc-500 leading-relaxed">
            Sign in with the username and password defined in the server environment
            (<code className="text-xs text-brand-400">SITE_ADMIN_USERNAME</code> /{' '}
            <code className="text-xs text-brand-400">SITE_ADMIN_PASSWORD</code>). This is separate
            from creator and brand accounts.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-10 flex items-center gap-2">
            <img src={logo} alt="SYNC" className="h-8 w-auto" />
            <Shield className="h-8 w-8 text-brand-500" />
          </div>

          <h2 className="text-xl font-bold text-zinc-100 mb-1">Admin sign in</h2>
          <p className="text-sm text-zinc-500 mb-8">
            Creator or brand?{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">
              Standard login
            </Link>
          </p>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-950/40 border border-red-900/50 text-red-200 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Admin username"
              placeholder="From SITE_ADMIN_USERNAME"
              icon={<Shield className="h-4 w-4" />}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              autoFocus
              autoComplete="username"
            />
            <Input
              label="Admin password"
              type="password"
              placeholder="From SITE_ADMIN_PASSWORD"
              icon={<Lock className="h-4 w-4" />}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              autoComplete="current-password"
            />

            <Button
              type="submit"
              loading={loading}
              className="w-full"
              size="lg"
              icon={<ArrowRight className="h-4 w-4" />}
            >
              Enter admin console
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
