import { useState, useEffect } from 'react';
import { BadgeDollarSign, RefreshCw, Search, TrendingUp, Wallet, Banknote, Smartphone, CreditCard } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const METHOD_COLORS = {
  cash: 'bg-green-100 text-green-700 border-green-200',
  upi: 'bg-purple-100 text-purple-700 border-purple-200',
  card: 'bg-blue-100 text-blue-700 border-blue-200',
  razorpay: 'bg-blue-100 text-blue-700 border-blue-200',
};

const METHOD_ICONS = {
  cash: Banknote, upi: Smartphone, card: CreditCard, razorpay: CreditCard,
};

const STATUS_COLORS = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-yellow-50 text-yellow-700 border-yellow-200',
};

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl border border-[#e5e7e0] p-4 flex items-center gap-4 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-gray-400 font-medium">{label}</p>
        <p className="text-lg font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function Transactions() {
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [txnRes, sumRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/transactions/summary'),
      ]);
      setTxns(txnRes.data.data || []);
      setSummary(sumRes.data.data);
    } catch (err) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const filtered = txns.filter(t => {
    const matchMethod = !filterMethod || t.method === filterMethod;
    const q = search.toLowerCase();
    const matchSearch = !search || (
      t.transactionId?.toLowerCase().includes(q) ||
      t.orderNumber?.toLowerCase().includes(q) ||
      t.clientName?.toLowerCase().includes(q) ||
      t.referenceId?.toLowerCase().includes(q)
    );
    return matchMethod && matchSearch;
  });

  const totalToday = summary?.todayRevenue || 0;
  const totalAll = summary?.totalRevenue || 0;

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <BadgeDollarSign size={22} className="text-green-600" /> Transactions
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Live payment ledger &amp; receipts</p>
        </div>
        <button onClick={fetchAll} className="btn-secondary self-start sm:self-auto flex items-center gap-1.5">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Today's Revenue" value={`₹${totalToday.toLocaleString('en-IN')}`} icon={TrendingUp} color="bg-green-50 text-green-600" />
        <StatCard label="Total Revenue" value={`₹${totalAll.toLocaleString('en-IN')}`} icon={Wallet} color="bg-blue-50 text-blue-600" />
        {summary?.methodBreakdown?.map(m => {
          const Icon = METHOD_ICONS[m._id] || CreditCard;
          return (
            <StatCard
              key={m._id}
              label={`${m._id.toUpperCase()} Revenue`}
              value={`₹${m.total.toLocaleString('en-IN')} (${m.count})`}
              icon={Icon}
              color={`${m._id === 'cash' ? 'bg-green-50 text-green-600' : m._id === 'upi' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'}`}
            />
          );
        })}
      </div>

      {/* Filters + Table */}
      <div className="bg-white rounded-xl border border-[#e5e7e0] shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-[#e5e7e0] bg-gray-50/60">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-8 w-full text-sm"
              placeholder="Search TXN ID, Order No., Client..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input text-sm"
            value={filterMethod}
            onChange={e => setFilterMethod(e.target.value)}
          >
            <option value="">All Methods</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="razorpay">Razorpay</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-auto max-h-[60vh]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-gray-50 z-10">
              <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-[#e5e7e0]">
                <th className="p-4">Date &amp; Time</th>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Order</th>
                <th className="p-4">Client</th>
                <th className="p-4">Method</th>
                <th className="p-4">Ref. / UTR</th>
                <th className="p-4 text-right">Amount</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7e0]">
              {loading ? (
                <tr><td colSpan={8} className="p-10 text-center">
                  <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-16 text-center text-gray-400 text-sm">
                  No transactions found.
                </td></tr>
              ) : filtered.map(t => {
                const Icon = METHOD_ICONS[t.method] || CreditCard;
                return (
                  <tr key={t._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="p-4">
                      <div className="text-xs font-medium text-gray-700">{new Date(t.createdAt).toLocaleDateString('en-IN')}</div>
                      <div className="text-[10px] text-gray-400">{new Date(t.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td className="p-4">
                      <span className="font-mono text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">{t.transactionId}</span>
                    </td>
                    <td className="p-4 text-xs font-semibold text-gray-700">{t.orderNumber}</td>
                    <td className="p-4">
                      <div className="text-xs font-medium text-gray-700">{t.clientName || 'Walk-in Guest'}</div>
                    </td>
                    <td className="p-4">
                      <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border w-fit ${METHOD_COLORS[t.method] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                        <Icon size={10} /> {t.method}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-500 font-mono">
                      {t.referenceId || t.razorpayPaymentId || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="p-4 text-right">
                      <span className="text-sm font-bold text-gray-900">₹{t.amount?.toLocaleString('en-IN')}</span>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${STATUS_COLORS[t.status] || ''}`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-[#e5e7e0] text-xs text-gray-400 bg-gray-50/40">
          {filtered.length} transaction{filtered.length !== 1 ? 's' : ''} shown
        </div>
      </div>
    </div>
  );
}
