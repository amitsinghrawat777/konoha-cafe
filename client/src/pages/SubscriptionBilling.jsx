import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BadgeCheck, CreditCard, RefreshCw } from 'lucide-react';
import api from '../utils/api';

const PAGE_SIZE = 8;

const STATUS_STYLES = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  trialing: 'bg-amber-100 text-amber-700 border-amber-200',
  past_due: 'bg-orange-100 text-orange-700 border-orange-200',
  unpaid: 'bg-rose-100 text-rose-700 border-rose-200',
  canceled: 'bg-gray-100 text-gray-700 border-gray-200',
  expired: 'bg-rose-100 text-rose-700 border-rose-200',
};

const TYPE_STYLES = {
  Payment: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  Failed: 'bg-rose-100 text-rose-700 border-rose-200',
};

const PLAN_OPTIONS = [
  { value: 'starter', label: 'Starter' },
  { value: 'premium', label: 'Premium' },
  { value: 'enterprise', label: 'Enterprise' },
];

const BILLING_CYCLE_OPTIONS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatStatus = (value) => String(value || '').replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const formatCurrency = (amount, currency = 'NPR') => {
  const normalizedAmount = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(normalizedAmount);
};

const getTimeLeftLabel = (subscription) => {
  if (subscription?.timeLeft?.label) return subscription.timeLeft.label;
  if (!subscription?.expiresAt) return 'Not available';

  const endDate = new Date(subscription.expiresAt).getTime();
  if (Number.isNaN(endDate)) return 'Not available';

  const diff = endDate - Date.now();
  if (diff <= 0) return 'Expired';

  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  return `${days} day${days === 1 ? '' : 's'} left`;
};

export default function SubscriptionBilling() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subscription, setSubscription] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [requestedPlan, setRequestedPlan] = useState('premium');
  const [requestedCycle, setRequestedCycle] = useState('monthly');
  const [changeLoading, setChangeLoading] = useState(false);
  const [changeMessage, setChangeMessage] = useState('');

  const fetchSubscription = async () => {
    const res = await api.get('/subscription');
    const details = res.data?.data || null;
    setSubscription(details);

    if (details?.pendingPlanCode) {
      setRequestedPlan(details.pendingPlanCode);
    }
    if (details?.pendingBillingCycle) {
      setRequestedCycle(details.pendingBillingCycle);
    }
  };

  const fetchHistory = async (page) => {
    const res = await api.get(`/subscription/invoices?page=${page}&limit=${PAGE_SIZE}`);
    setHistoryRows(res.data?.data || []);
    setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
  };

  const loadPageData = async (page) => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([fetchSubscription(), fetchHistory(page)]);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load billing data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPageData(currentPage);
  }, [currentPage]);

  const currentStatus = String(subscription?.status || 'active').toLowerCase();
  const statusStyle = STATUS_STYLES[currentStatus] || STATUS_STYLES.active;

  const statusAndPlanLabel = useMemo(() => {
    const status = formatStatus(subscription?.status || 'active');
    const plan = formatStatus(subscription?.plan || 'trial');
    if (status.toLowerCase() === 'trialing' || plan.toLowerCase() === 'trial') {
      return 'Trial';
    }
    return `${status} • ${plan}`;
  }, [subscription?.plan, subscription?.status]);

  const handleChangePlan = async () => {
    setChangeLoading(true);
    setChangeMessage('');

    try {
      const res = await api.post('/subscription/change-plan', {
        plan: requestedPlan,
        billingCycle: requestedCycle,
      });

      setChangeMessage(res.data?.data?.message || 'Plan change requested. Waiting for webhook confirmation.');
      await fetchSubscription();
    } catch (err) {
      setChangeMessage(err.response?.data?.message || 'Could not start plan change flow.');
    } finally {
      setChangeLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <section className="rounded-2xl bg-[#f1f4f2] text-[#2d3432] shadow-[0_20px_40px_rgba(45,52,50,0.06)] animate-fade-in overflow-hidden">
        <div className="px-5 py-5 sm:px-7 bg-white/70 backdrop-blur-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#2d3432]">Subscription &amp; Billing</h1>
              <p className="mt-1 text-sm text-[#4d626c]">Manage plans, invoices, and payment status in one place.</p>
            </div>

            <button
              type="button"
              onClick={() => {
                document.getElementById('billing-plan-action')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#1c6d25] to-[#2e7d32] hover:from-[#16581e] hover:to-[#256629] transition-colors"
            >
              <ArrowUpRight size={15} />
              <span>View plans &amp; upgrade</span>
            </button>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {loading && (
            <div className="rounded-xl bg-white px-4 py-8 text-center text-sm text-[#4d626c] shadow-[0_12px_30px_rgba(45,52,50,0.06)]">
              <span className="inline-flex items-center gap-2">
                <RefreshCw size={15} className="animate-spin" />
                Loading subscription details...
              </span>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-[0_10px_24px_rgba(127,29,29,0.08)]">
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              <section className="rounded-xl bg-white shadow-[0_12px_30px_rgba(45,52,50,0.06)] animate-slide-up">
                <div className="flex items-center justify-between px-4 py-4 sm:px-5">
                  <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle}`}>
                    <BadgeCheck size={13} />
                    <span>{statusAndPlanLabel}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 px-4 py-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-5">
                  <div className="rounded-lg bg-[#f8faf8] px-3 py-3">
                    <p className="text-xs text-[#4d626c]">Plan</p>
                    <p className="mt-1 text-sm font-medium text-[#2d3432]">{formatStatus(subscription?.plan || 'trial')}</p>
                  </div>
                  <div className="rounded-lg bg-[#f8faf8] px-3 py-3">
                    <p className="text-xs text-[#4d626c]">Started</p>
                    <p className="mt-1 text-sm font-medium text-[#2d3432]">{formatDate(subscription?.startedAt)}</p>
                  </div>
                  <div className="rounded-lg bg-[#f8faf8] px-3 py-3">
                    <p className="text-xs text-[#4d626c]">Expires</p>
                    <p className="mt-1 text-sm font-medium text-[#2d3432]">{formatDate(subscription?.expiresAt)}</p>
                  </div>
                  <div className="rounded-lg bg-[#f8faf8] px-3 py-3">
                    <p className="text-xs text-[#4d626c]">Time left</p>
                    <p className="mt-1 text-sm font-medium text-[#2d3432]">{getTimeLeftLabel(subscription)}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-1 rounded-b-xl bg-[#f8faf8] px-4 py-3 text-xs text-[#4d626c] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <span>Subscription ID: <span className="font-mono text-[#2d3432]">{subscription?.subscriptionId || '—'}</span></span>
                  <span>Status: <span className="font-medium text-[#2d3432]">{formatStatus(subscription?.status || 'active')}</span></span>
                </div>
              </section>

              <section className="rounded-xl bg-white shadow-[0_12px_30px_rgba(45,52,50,0.06)] animate-slide-up">
                <div className="flex items-center justify-between px-4 py-4 sm:px-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#2d3432]">Payment History</h2>
                    <p className="text-xs text-[#4d626c]">Recent subscription invoices and payment status.</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] table-auto text-sm">
                    <thead className="bg-[#f8faf8] text-xs uppercase tracking-wide text-[#4d626c]">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold">Date</th>
                        <th className="px-4 py-3 text-left font-semibold">Plan</th>
                        <th className="px-4 py-3 text-left font-semibold">Amount</th>
                        <th className="px-4 py-3 text-left font-semibold">Method</th>
                        <th className="px-4 py-3 text-left font-semibold">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#4d626c]">
                            No billing history found yet.
                          </td>
                        </tr>
                      ) : (
                        historyRows.map((row) => {
                          const badgeClass = TYPE_STYLES[row.type] || 'bg-slate-100 text-slate-700 border-slate-200';
                          return (
                            <tr key={row.id} className="odd:bg-white even:bg-[#f8faf8] transition-colors hover:bg-[#edf4ef]">
                              <td className="px-4 py-3 text-[#2d3432]">{formatDate(row.date)}</td>
                              <td className="px-4 py-3 text-[#4d626c]">{row.plan || '—'}</td>
                              <td className="px-4 py-3 text-[#2d3432] font-medium">{formatCurrency(row.amount, row.currency)}</td>
                              <td className="px-4 py-3 text-[#4d626c]">{row.method || '—'}</td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                                  {row.type || '—'}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 bg-[#f8faf8] px-4 py-3 text-xs text-[#4d626c] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <span>
                    Showing page {pagination.page || 1} of {pagination.totalPages || 1} • {pagination.total || 0} records
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!pagination.hasPrev}
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#2d3432] shadow-[0_1px_3px_rgba(45,52,50,0.08)] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#eef3ef]"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={!pagination.hasNext}
                      onClick={() => setCurrentPage((prev) => prev + 1)}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#2d3432] shadow-[0_1px_3px_rgba(45,52,50,0.08)] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#eef3ef]"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>

              <section id="billing-plan-action" className="rounded-xl bg-white shadow-[0_12px_30px_rgba(45,52,50,0.06)] animate-slide-up">
                <div className="flex flex-col gap-4 px-4 py-5 sm:px-5 md:flex-row md:items-end md:justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#2d3432]">Change plan or upgrade</h2>
                    <p className="mt-1 text-xs text-[#4d626c]">
                      Upgrades and downgrades are finalized only after webhook confirmation.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="flex flex-col gap-1 text-xs text-[#4d626c]">
                      Plan
                      <select
                        id="billing-plan"
                        name="billing-plan"
                        value={requestedPlan}
                        onChange={(e) => setRequestedPlan(e.target.value)}
                        className="h-10 min-w-[140px] rounded-lg bg-[#f8faf8] px-3 text-sm text-[#2d3432] outline-none focus:ring-2 focus:ring-[#1c6d25]/20"
                      >
                        {PLAN_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1 text-xs text-[#4d626c]">
                      Billing cycle
                      <select
                        id="billing-cycle"
                        name="billing-cycle"
                        value={requestedCycle}
                        onChange={(e) => setRequestedCycle(e.target.value)}
                        className="h-10 min-w-[130px] rounded-lg bg-[#f8faf8] px-3 text-sm text-[#2d3432] outline-none focus:ring-2 focus:ring-[#1c6d25]/20"
                      >
                        {BILLING_CYCLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={handleChangePlan}
                      disabled={changeLoading}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white bg-gradient-to-r from-[#1c6d25] to-[#2e7d32] hover:from-[#16581e] hover:to-[#256629] disabled:opacity-70"
                    >
                      <CreditCard size={15} />
                      {changeLoading ? 'Requesting...' : 'Change plan or upgrade'}
                    </button>
                  </div>
                </div>

                {changeMessage && (
                  <div className="px-4 pb-4 text-xs text-[#2d3432] sm:px-5">
                    {changeMessage}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
