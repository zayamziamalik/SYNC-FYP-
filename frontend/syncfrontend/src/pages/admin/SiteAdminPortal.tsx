import { useCallback, useEffect, useState, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  Handshake,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';
import { siteAdminService } from '../../services/siteAdmin';
import { siteAdminAuth } from '../../services/siteAdminAuth';
import { handleApiError } from '../../services/api';
import { Loading } from '../../components/ui/Loading';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import type {
  SiteAdminOverview,
  SiteAdminUserRow,
  SiteAdminPaymentRow,
  SiteAdminPaymentSummary,
  SiteAdminCollaborationRow,
} from '../../types/siteAdmin';

type AdminTab = 'overview' | 'users' | 'payments' | 'collaborations';

export default function SiteAdminPortal() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<SiteAdminOverview | null>(null);

  const [usersData, setUsersData] = useState<{
    results: SiteAdminUserRow[];
    count: number;
    page: number;
    total_pages: number;
  } | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const userFiltersRef = useRef({ search: '', role: '' });
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: 'INFLUENCER',
    is_active: true,
    is_staff: false,
    is_superuser: false,
  });
  const [savingUser, setSavingUser] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  const [paymentsData, setPaymentsData] = useState<{
    results: SiteAdminPaymentRow[];
    count: number;
    page: number;
    total_pages: number;
    summary: SiteAdminPaymentSummary;
  } | null>(null);
  const [releasingPaymentId, setReleasingPaymentId] = useState<number | null>(null);
  const [paymentCompletionFilter, setPaymentCompletionFilter] = useState<
    '' | 'incomplete' | 'complete'
  >('');
  const [paymentDateFrom, setPaymentDateFrom] = useState('');
  const [paymentDateTo, setPaymentDateTo] = useState('');

  const [collabData, setCollabData] = useState<{
    results: SiteAdminCollaborationRow[];
    count: number;
    page: number;
    total_pages: number;
  } | null>(null);
  const [collabStatus, setCollabStatus] = useState('');
  const [collabPaid, setCollabPaid] = useState('');
  const collabFiltersRef = useRef({ status: '', paid: '' });

  const showErr = useCallback((err: unknown) => {
    setToast(handleApiError(err));
    setTimeout(() => setToast(''), 5000);
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const d = await siteAdminService.getOverview();
      setOverview(d);
    } catch (e) {
      showErr(e);
    } finally {
      setLoading(false);
    }
  }, [showErr]);

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const f = userFiltersRef.current;
        const d = await siteAdminService.getUsers({
          page,
          page_size: 20,
          search: f.search || undefined,
          role: f.role || undefined,
        });
        setUsersData({
          results: d.results,
          count: d.count,
          page: d.page,
          total_pages: d.total_pages,
        });
      } catch (e) {
        showErr(e);
      } finally {
        setLoading(false);
      }
    },
    [showErr],
  );

  const loadPayments = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const completion = paymentCompletionFilter || undefined;
        const d = await siteAdminService.getPayments({
          page,
          page_size: 25,
          completion,
          date_from: paymentDateFrom || undefined,
          date_to: paymentDateTo || undefined,
          timezone_offset_minutes: new Date().getTimezoneOffset(),
        });
        setPaymentsData({
          results: d.results,
          count: d.count,
          page: d.page,
          total_pages: d.total_pages,
          summary: d.summary,
        });
      } catch (e) {
        showErr(e);
      } finally {
        setLoading(false);
      }
    },
    [showErr, paymentCompletionFilter, paymentDateFrom, paymentDateTo],
  );

  const releasePayment = async (paymentId: number) => {
    if (!paymentsData) return;
    setReleasingPaymentId(paymentId);
    try {
      const updated = await siteAdminService.releasePayment(paymentId);
      setPaymentsData({
        ...paymentsData,
        results: paymentsData.results.map((p) => (p.id === updated.id ? updated : p)),
      });
      setToast('Payment released to influencer.');
      setTimeout(() => setToast(''), 4000);
    } catch (e) {
      showErr(e);
    } finally {
      setReleasingPaymentId(null);
    }
  };

  const loadCollabs = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const f = collabFiltersRef.current;
        const d = await siteAdminService.getCollaborations({
          page,
          page_size: 25,
          status: f.status || undefined,
          paid: f.paid || undefined,
        });
        setCollabData({
          results: d.results,
          count: d.count,
          page: d.page,
          total_pages: d.total_pages,
        });
      } catch (e) {
        showErr(e);
      } finally {
        setLoading(false);
      }
    },
    [showErr],
  );

  useEffect(() => {
    if (tab === 'overview') loadOverview();
  }, [tab, loadOverview]);

  useEffect(() => {
    if (tab === 'users') loadUsers(1);
  }, [tab, loadUsers]);

  useEffect(() => {
    if (tab === 'payments') loadPayments(1);
  }, [tab, loadPayments]);

  useEffect(() => {
    if (tab === 'collaborations') loadCollabs(1);
  }, [tab, loadCollabs]);

  const applyUserFilters = () => {
    userFiltersRef.current = {
      search: userSearch.trim(),
      role: userRoleFilter,
    };
    loadUsers(1);
  };

  const startEditingUser = (user: SiteAdminUserRow) => {
    setEditingUserId(user.id);
    setUserForm({
      username: user.username,
      email: user.email,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      role: user.role,
      is_active: user.is_active,
      is_staff: user.is_staff,
      is_superuser: user.is_superuser,
    });
  };

  const cancelEditingUser = () => {
    setEditingUserId(null);
    setSavingUser(false);
  };

  const saveUser = async () => {
    if (editingUserId == null || !usersData) return;
    setSavingUser(true);
    try {
      const updated = await siteAdminService.updateUser(editingUserId, userForm);
      setUsersData({
        ...usersData,
        results: usersData.results.map((user) => (user.id === updated.id ? updated : user)),
      });
      setToast('User updated.');
      setTimeout(() => setToast(''), 4000);
      setEditingUserId(null);
    } catch (e) {
      showErr(e);
    } finally {
      setSavingUser(false);
    }
  };

  const deleteUser = async (user: SiteAdminUserRow) => {
    if (!usersData) return;
    const confirmed = window.confirm(
      `Delete user "${user.username}"? This also removes related profile records.`,
    );
    if (!confirmed) return;

    setDeletingUserId(user.id);
    try {
      await siteAdminService.deleteUser(user.id);
      const remaining = usersData.results.filter((item) => item.id !== user.id);
      setUsersData({
        ...usersData,
        count: Math.max(0, usersData.count - 1),
        results: remaining,
      });
      setToast(`User "${user.username}" deleted.`);
      setTimeout(() => setToast(''), 4000);
      if (editingUserId === user.id) {
        setEditingUserId(null);
      }
    } catch (e) {
      showErr(e);
    } finally {
      setDeletingUserId(null);
    }
  };

  const applyCollabFilters = () => {
    collabFiltersRef.current = {
      status: collabStatus,
      paid: collabPaid,
    };
    loadCollabs(1);
  };

  const handleLogout = () => {
    siteAdminAuth.clearToken();
    navigate('/admin/login', { replace: true });
  };

  const navBtn = (id: AdminTab, label: string, icon: ReactNode) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
        tab === id
          ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
          : 'text-zinc-400 hover:bg-surface-200 hover:text-zinc-200 border border-transparent'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-surface-0 flex">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg bg-white border border-gray-200 text-sm text-gray-700 shadow-lg max-w-md">
          {toast}
        </div>
      )}

      <aside className="w-56 shrink-0 border-r border-surface-300 bg-surface-50 flex flex-col">
        <div className="p-4 border-b border-surface-300">
          <div className="flex items-center gap-2 text-brand-400">
            <Shield className="h-6 w-6" />
            <span className="font-semibold text-zinc-100">Site admin</span>
          </div>
          <p className="text-xs text-zinc-600 mt-2">Session from env admin credentials</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navBtn('overview', 'Overview', <LayoutDashboard className="h-4 w-4" />)}
          {navBtn('users', 'Users', <Users className="h-4 w-4" />)}
          {navBtn('payments', 'Payments', <Wallet className="h-4 w-4" />)}
          {navBtn('collaborations', 'Collaborations', <Handshake className="h-4 w-4" />)}
        </nav>
        <div className="p-3 border-t border-surface-300">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-500 hover:text-red-400 hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <h1 className="text-2xl font-bold text-zinc-100 mb-6 capitalize">{tab}</h1>

        {loading && tab === 'overview' && !overview ? (
          <Loading fullScreen text="Loading..." />
        ) : null}

        {tab === 'overview' && overview && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Total users" value={overview.users_total} />
            <Stat label="Influencers" value={overview.users_influencer} />
            <Stat label="Businesses" value={overview.users_business} />
            <Stat label="Staff users" value={overview.users_staff} />
            <Stat label="Collaborations" value={overview.collaborations_total} />
            <Stat label="Pending collabs" value={overview.collaborations_pending} />
            <Stat label="Accepted collabs" value={overview.collaborations_accepted} />
            <Stat label="Demo payments" value={overview.payments_count} />
            <Card className="col-span-2 lg:col-span-4 p-4">
              <p className="text-sm text-zinc-500 mb-1">Total payment volume (demo)</p>
              <p className="text-2xl font-semibold text-emerald-400">
                ${Number(overview.payments_total_amount).toLocaleString()}
              </p>
            </Card>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 items-end max-w-3xl">
              <div className="flex-1 min-w-[200px]">
                <Input
                  label="Search"
                  placeholder="Username, email, name…"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  icon={<Search className="h-4 w-4" />}
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Role</label>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                >
                  <option value="">All roles</option>
                  <option value="INFLUENCER">Influencer</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </div>
              <Button type="button" onClick={applyUserFilters}>
                Apply
              </Button>
            </div>

            {loading && tab === 'users' && !usersData ? (
              <p className="text-sm text-zinc-500">Loading users…</p>
            ) : null}

            {usersData && (
              <>
                <Card className="overflow-x-auto !p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-surface-300 text-left text-xs text-zinc-500 uppercase">
                        <th className="p-3">User</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Profiles</th>
                        <th className="p-3">Flags</th>
                        <th className="p-3">Joined</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersData.results.map((u) => (
                        <tr key={u.id} className="border-b border-surface-300/80">
                          <td className="p-3">
                            <div className="font-medium text-zinc-200">{u.username}</div>
                            <div className="text-xs text-zinc-500">{u.email}</div>
                          </td>
                          <td className="p-3">
                            <Badge variant="purple">{u.role}</Badge>
                          </td>
                          <td className="p-3 text-xs text-zinc-400">
                            {u.influencer_profile_id != null && (
                              <span className="mr-2">IG #{u.influencer_profile_id}</span>
                            )}
                            {u.business_profile_id != null && (
                              <span>Biz #{u.business_profile_id}</span>
                            )}
                            {u.influencer_profile_id == null && u.business_profile_id == null && '—'}
                          </td>
                          <td className="p-3">
                            {!u.is_active && <Badge variant="danger">inactive</Badge>}
                            {u.is_staff && <Badge variant="warning">staff</Badge>}
                            {u.is_superuser && <Badge variant="warning">super</Badge>}
                            {u.is_active && !u.is_staff && !u.is_superuser && (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>
                          <td className="p-3 text-xs text-zinc-500 whitespace-nowrap">
                            {u.date_joined
                              ? new Date(u.date_joined).toLocaleDateString()
                              : '—'}
                          </td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => startEditingUser(u)}
                                icon={<Pencil className="h-4 w-4" />}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="danger"
                                loading={deletingUserId === u.id}
                                onClick={() => deleteUser(u)}
                                icon={<Trash2 className="h-4 w-4" />}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
                <Pagination
                  page={usersData.page}
                  totalPages={usersData.total_pages}
                  onPage={(p) => loadUsers(p)}
                />
              </>
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Collab status</label>
                <select
                  value={paymentCompletionFilter}
                  onChange={(e) =>
                    setPaymentCompletionFilter(e.target.value as '' | 'incomplete' | 'complete')
                  }
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                >
                  <option value="">All</option>
                  <option value="incomplete">Incomplete</option>
                  <option value="complete">Complete</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">From</label>
                <input
                  type="date"
                  value={paymentDateFrom}
                  onChange={(e) => setPaymentDateFrom(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">To</label>
                <input
                  type="date"
                  value={paymentDateTo}
                  onChange={(e) => setPaymentDateTo(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                />
              </div>
              <Button type="button" onClick={() => loadPayments(1)}>
                Apply
              </Button>
            </div>
            {loading && !paymentsData ? (
              <p className="text-sm text-zinc-500">Loading payments…</p>
            ) : null}
            {paymentsData && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <Stat label="Current Holdings" valueMoney={paymentsData.summary.current_holdings} />
                  <Stat
                    label="Commission of Current Holdings"
                    valueMoney={paymentsData.summary.commission_current_holdings}
                  />
                  <Stat
                    label="Holdings To be Released"
                    valueMoney={paymentsData.summary.holdings_to_be_released}
                  />
                  <Stat label="Holdings Released" valueMoney={paymentsData.summary.holdings_released} />
                  <Stat label="Total Volume Managed" valueMoney={paymentsData.summary.total_volume_managed} />
                  <Stat
                    label="Total Commission Earned"
                    valueMoney={paymentsData.summary.total_commission_earned}
                  />
                </div>
                <Card className="overflow-x-auto !p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-surface-300 text-left text-xs text-zinc-500 uppercase">
                        <th className="p-3">Reference</th>
                        <th className="p-3">Brand</th>
                        <th className="p-3">Creator</th>
                        <th className="p-3">Gross / Net</th>
                        <th className="p-3">Payment status</th>
                        <th className="p-3">Released Amount</th>
                        <th className="p-3">When</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentsData.results.map((p) => (
                        <tr key={p.id} className="border-b border-surface-300/80">
                          <td className="p-3 font-mono text-xs text-brand-400">{p.demo_reference}</td>
                          <td className="p-3 text-zinc-200">{p.business_company}</td>
                          <td className="p-3 text-zinc-400">@{p.influencer_handle}</td>
                          <td className="p-3">
                            <div className="text-emerald-400 font-medium">
                              ${Number(p.amount).toLocaleString()} {p.currency}
                            </div>
                            <div className="text-xs text-zinc-500">
                              Net: ${Number(p.influencer_payout_amount).toLocaleString()} · Fee: $
                              {Number(p.platform_fee_amount).toLocaleString()}
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge variant={p.status === 'RELEASED' ? 'success' : 'warning'}>
                              {p.status}
                            </Badge>
                            <div className="text-xs text-zinc-600 mt-1">
                              B:{p.business_marked_complete ? 'yes' : 'no'} / I:
                              {p.influencer_marked_complete ? 'yes' : 'no'}
                            </div>
                          </td>
                          <td className="p-3 text-xs whitespace-nowrap">
                            {p.status === 'RELEASED' ? (
                              <span className="text-emerald-400 font-medium">
                                ${Number(p.influencer_payout_amount).toLocaleString()} {p.currency}
                              </span>
                            ) : (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>
                          <td className="p-3 text-xs text-zinc-500 whitespace-nowrap">
                            {new Date(p.created_at).toLocaleString()}
                          </td>
                          <td className="p-3">
                            {p.can_release ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => releasePayment(p.id)}
                                loading={releasingPaymentId === p.id}
                              >
                                Release
                              </Button>
                            ) : (
                              <span className="text-xs text-zinc-600">
                                {p.status === 'RELEASED' ? 'Done' : 'Await completion'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
                <Pagination
                  page={paymentsData.page}
                  totalPages={paymentsData.total_pages}
                  onPage={(p) => loadPayments(p)}
                />
              </>
            )}
          </div>
        )}

        {tab === 'collaborations' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Status</label>
                <select
                  value={collabStatus}
                  onChange={(e) => setCollabStatus(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                >
                  <option value="">Any</option>
                  <option value="PENDING">Pending</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Paid</label>
                <select
                  value={collabPaid}
                  onChange={(e) => setCollabPaid(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-surface-50 border border-surface-300 text-sm text-zinc-200 min-h-[42px]"
                >
                  <option value="">Any</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>
              <Button type="button" onClick={applyCollabFilters}>
                Apply
              </Button>
            </div>

            {loading && !collabData ? (
              <p className="text-sm text-zinc-500">Loading collaborations…</p>
            ) : null}

            {collabData && (
              <>
                <Card className="overflow-x-auto !p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-surface-300 text-left text-xs text-zinc-500 uppercase">
                        <th className="p-3">ID</th>
                        <th className="p-3">Brand</th>
                        <th className="p-3">Creator</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Paid</th>
                        <th className="p-3">Offer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collabData.results.map((c) => (
                        <tr key={c.id} className="border-b border-surface-300/80">
                          <td className="p-3 text-zinc-500">{c.id}</td>
                          <td className="p-3 text-zinc-200">{c.business_name}</td>
                          <td className="p-3 text-zinc-400">@{c.influencer_handle}</td>
                          <td className="p-3">
                            <Badge
                              variant={
                                c.status === 'ACCEPTED'
                                  ? 'success'
                                  : c.status === 'REJECTED'
                                    ? 'danger'
                                    : c.status === 'CANCELLED'
                                      ? 'warning'
                                      : 'warning'
                              }
                            >
                              {c.status}
                            </Badge>
                          </td>
                          <td className="p-3">{c.is_paid ? 'Yes' : 'No'}</td>
                          <td className="p-3 text-zinc-400">
                            {c.budget_offer != null
                              ? `$${Number(c.budget_offer).toLocaleString()}`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
                <Pagination
                  page={collabData.page}
                  totalPages={collabData.total_pages}
                  onPage={(p) => loadCollabs(p)}
                />
              </>
            )}
          </div>
        )}
      </main>

      <Modal
        open={editingUserId != null}
        onClose={cancelEditingUser}
        title="Edit user"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Update account details and access flags.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Username"
              value={userForm.username}
              onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            />
            <Input
              label="First name"
              value={userForm.first_name}
              onChange={(e) => setUserForm({ ...userForm, first_name: e.target.value })}
            />
            <Input
              label="Last name"
              value={userForm.last_name}
              onChange={(e) => setUserForm({ ...userForm, last_name: e.target.value })}
            />
            <div>
              <label className="block text-xs text-gray-600 mb-1">Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-gray-300 text-sm text-gray-900 min-h-[42px]"
              >
                <option value="INFLUENCER">Influencer</option>
                <option value="BUSINESS">Business</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={userForm.is_active}
                onChange={(e) => setUserForm({ ...userForm, is_active: e.target.checked })}
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={userForm.is_staff}
                onChange={(e) => setUserForm({ ...userForm, is_staff: e.target.checked })}
              />
              Staff
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={userForm.is_superuser}
                onChange={(e) => setUserForm({ ...userForm, is_superuser: e.target.checked })}
              />
              Superuser
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={cancelEditingUser}>
              Cancel
            </Button>
            <Button type="button" loading={savingUser} onClick={saveUser}>
              Save changes
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Stat({
  label,
  value,
  valueMoney,
}: {
  label: string;
  value?: number;
  valueMoney?: string;
}) {
  const display = valueMoney != null
    ? `$${Number(valueMoney).toLocaleString()}`
    : (value ?? 0).toLocaleString();
  return (
    <Card className="p-4">
      <p className="text-xs text-zinc-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-zinc-100">{display}</p>
    </Card>
  );
}

function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-4">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        icon={<ChevronLeft className="h-4 w-4" />}
      >
        Prev
      </Button>
      <span className="text-sm text-zinc-500">
        Page {page} of {totalPages}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
        icon={<ChevronRight className="h-4 w-4" />}
      >
        Next
      </Button>
    </div>
  );
}
