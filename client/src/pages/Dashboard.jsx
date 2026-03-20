import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, Users, LayoutGrid, RefreshCw, AlertTriangle,
  TrendingUp, CreditCard, ArrowRight, ReceiptText, ShoppingBag,
  CheckCircle2, Clock3,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

/* ── Table status colours ── */
const TABLE_STATUS_COLORS = {
  free:     { bg: 'bg-[#16a34a]/10 border-[#16a34a]/30 text-[#16a34a]', dot: 'bg-[#16a34a]',  label: 'Free'     },
  occupied: { bg: 'bg-orange-100 border-orange-300/50 text-orange-700', dot: 'bg-orange-500', label: 'Active'   },
  booked:   { bg: 'bg-blue-100 border-blue-300/50 text-blue-700',       dot: 'bg-blue-500',   label: 'Booked'   },
  reserved: { bg: 'bg-purple-100 border-purple-300/50 text-purple-700', dot: 'bg-purple-500', label: 'Reserved' },
};

const PAY_COLORS = { cash: '#16a34a', card: '#3b82f6', upi: '#f59e0b', online: '#8b5cf6' };
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function CollTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-[#e5e7e0] rounded-xl px-3 py-2 shadow-lg text-xs">
      <p className="text-gray-500 font-medium mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: p.fill }} />
          <span className="text-gray-500 capitalize">{p.dataKey}</span>
          <span className="ml-auto font-bold text-gray-900">₹{p.value.toLocaleString('en-IN')}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [stats,       setStats]       = useState(null);
  const [tables,      setTables]      = useState([]);
  const [menuItems,   setMenuItems]   = useState([]);
  const [inventory,   setInventory]   = useState([]);
  const [orders,      setOrders]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [floorFilter, setFloorFilter] = useState('all');
  const [topFilter,   setTopFilter]   = useState('top-selling');
  const { socket } = useSocket() || {};

  const fetchAll = useCallback(async () => {
    try {
      const [sRes, tRes, mRes, iRes, oRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/tables'),
        api.get('/menu'),
        api.get('/inventory'),
        api.get('/orders?limit=200'),
      ]);
      setStats(sRes.data.data || sRes.data);
      setTables(tRes.data.data || tRes.data || []);
      setMenuItems(mRes.data.data || mRes.data || []);
      setInventory(iRes.data.data || iRes.data || []);
      setOrders(oRes.data.data || oRes.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => {
    if (!socket) return;
    const evs = ['orderCreated', 'orderUpdated', 'tableStatusChanged'];
    evs.forEach(e => socket.on(e, fetchAll));
    return () => evs.forEach(e => socket.off(e, fetchAll));
  }, [socket, fetchAll]);

  /* derived */
  const ts          = stats?.tableStats ?? {};
  const totalTables = Object.values(ts).reduce((a, b) => a + b, 0);
  const revenue     = stats?.todayRevenue ?? 0;
  const avgCover    = stats?.avgBill ?? 0;
  const turnRatio   = totalTables > 0 ? ((ts.occupied ?? 0) / totalTables).toFixed(2) : '0.00';
  const orderCount  = stats?.todayOrders ?? 0;

  /* Collection Summary — real order paymentMethod aggregated by weekday (Relative to newest data) */
  const newestOrderDate = orders.length > 0 ? new Date(orders[0].createdAt) : new Date();
  const startOfWeek = new Date(newestOrderDate.getFullYear(), newestOrderDate.getMonth(), newestOrderDate.getDate() - newestOrderDate.getDay());

  const thisWeekOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    return d >= startOfWeek;
  });

  const collData = SHORT_DAYS.map((day, i) => {
    const dayOrders = thisWeekOrders.filter(o => new Date(o.createdAt).getDay() === i);
    const sum = (methods) => dayOrders
      .filter(o => methods.includes(String(o.paymentMethod || 'cash').toLowerCase()))
      .reduce((acc, o) => acc + (o.total ?? 0), 0);
    return {
      day,
      cash: Math.round(sum(['cash'])),
      card: Math.round(sum(['card'])),
      upi:  Math.round(sum(['upi'])),
      online: Math.round(sum(['razorpay'])),
    };
  });
  const hasCollData = collData.some(d => d.cash + d.card + d.upi + (d.online || 0) > 0);

  /* Critical Stock — real inventory minStock threshold */
  const lowStock = inventory
    .filter(it => it.quantity <= (it.minStock ?? 0) && it.minStock > 0)
    .slice(0, 6);

  /* Top selling */
  const topItems = [...menuItems]
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
    .slice(0, 6);

  /* Floor plan */
  const sections = ['all', ...new Set(tables.map(t => t.section).filter(Boolean))];
  const filteredTables = floorFilter === 'all'
    ? tables
    : tables.filter(t => t.section === floorFilter);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-4 animate-slide-up">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-0.5">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAll} className="gap-1.5 text-xs h-8">
          <RefreshCw size={11} /> Refresh
        </Button>
      </div>

      {/* Row 1: Stats + Collection + Stock */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">

        {/* Left KPI grid — 3 cols */}
        <div className="xl:col-span-3 grid grid-cols-2 gap-2">

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <IndianRupee size={11} className="text-green-600 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Revenue</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">Rs. {revenue.toLocaleString('en-IN')}</p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <Users size={11} className="text-blue-500 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Guests</span>
            </div>
            <p className="text-base font-bold text-gray-900 leading-none">
              {ts.occupied ?? 0} Tables · {(ts.occupied ?? 0) * 4} Pax
            </p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp size={11} className="text-purple-500 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Avg/Cover</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">Rs. {avgCover.toLocaleString('en-IN')}</p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <LayoutGrid size={11} className="text-orange-500 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Occupied</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">{ts.occupied ?? 0}/{totalTables}</p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <RefreshCw size={11} className="text-cyan-500 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Turn Ratio</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">{turnRatio}</p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-1.5 mb-2">
              <Clock3 size={11} className="text-purple-500 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Reserved</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">{ts.reserved ?? 0}</p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow col-span-2">
            <div className="flex items-center gap-1.5 mb-2">
              <ReceiptText size={11} className="text-green-600 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">NIC Settlement</span>
            </div>
            <p className="text-base font-bold text-gray-900 leading-none">
              {orderCount} Bills · Rs. {revenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="bg-white border border-[#e5e7e0] rounded-xl p-3 hover:shadow-sm transition-shadow col-span-2">
            <div className="flex items-center gap-1.5 mb-2">
              <CheckCircle2 size={11} className="text-green-600 shrink-0" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Available</span>
            </div>
            <p className="text-lg font-bold text-gray-900 leading-none">{ts.free ?? 0}</p>
          </div>

        </div>

        {/* Collection Summary — 5 cols */}
        <div className="xl:col-span-5 bg-white border border-[#e5e7e0] rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                <CreditCard size={14} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Collection Summary</p>
                <p className="text-[10px] text-gray-400">Payment breakdown</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {Object.entries(PAY_COLORS).map(([method, color]) => (
                <div key={method} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: color }} />
                  <span className="text-[10px] text-gray-400 capitalize">{method}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[160px]">
            {hasCollData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={collData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CollTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                  <Bar dataKey="cash" stackId="a" fill={PAY_COLORS.cash} radius={[0,0,0,0]} maxBarSize={24} />
                  <Bar dataKey="card" stackId="a" fill={PAY_COLORS.card} radius={[0,0,0,0]} maxBarSize={24} />
                  <Bar dataKey="upi"  stackId="a" fill={PAY_COLORS.upi}  radius={[0,0,0,0]} maxBarSize={24} />
                  <Bar dataKey="online" stackId="a" fill={PAY_COLORS.online} radius={[3,3,0,0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="text-xs text-gray-400 text-center">No collection data. No payments received today.</p>
              </div>
            )}
          </div>
        </div>

        {/* Critical Stock — 4 cols */}
        <div className="xl:col-span-4 bg-white border border-[#e5e7e0] rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                <AlertTriangle size={14} className="text-red-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Critical Stock Alerts</p>
                <p className="text-[10px] text-gray-400">Below minimum level</p>
              </div>
            </div>
            <Link to="/inventory" className="text-[10px] text-green-600 hover:text-green-700 font-semibold">See All</Link>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto">
            {lowStock.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 size={28} className="text-green-400 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No low stock alerts. All products are well stocked.</p>
              </div>
            ) : lowStock.map(item => (
              <div key={item._id} className="flex items-center justify-between p-2.5 bg-red-50 rounded-xl border border-red-100">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{item.name}</p>
                  <p className="text-[10px] text-red-500 mt-0.5">
                    {item.quantity} {item.unit} · min: {item.minStock} {item.unit}
                  </p>
                </div>
                <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full shrink-0 ml-2">Low</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Row 2: Top Selling + Floor Plan */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">

        {/* Top Selling — 4 cols */}
        <div className="xl:col-span-4 bg-white border border-[#e5e7e0] rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag size={14} className="text-gray-400" />
              <h2 className="text-sm font-bold text-gray-900">Top Selling Items</h2>
            </div>
            <Select value={topFilter} onValueChange={setTopFilter}>
              <SelectTrigger className="h-7 w-[110px] text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="top-selling">Top selling</SelectItem>
                <SelectItem value="revenue">By revenue</SelectItem>
                <SelectItem value="quantity">By quantity</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 space-y-2 min-h-[200px]">
            {topItems.length === 0 ? (
              <div className="h-full flex items-center justify-center py-12">
                <p className="text-xs text-gray-400">No sales data for today.</p>
              </div>
            ) : topItems.map((item, i) => (
              <div key={item._id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                <span className="text-[10px] font-bold text-gray-300 w-4 shrink-0">#{i + 1}</span>
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                    <ShoppingBag size={13} className="text-gray-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{item.name}</p>
                  <p className="text-[10px] text-gray-400">{item.category?.name ?? 'Uncategorised'}</p>
                </div>
                <p className="text-xs font-bold text-gray-900 shrink-0">₹{(item.price ?? 0).toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Floor Plan — 8 cols */}
        <div className="xl:col-span-8 bg-white border border-[#e5e7e0] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <LayoutGrid size={14} className="text-gray-400" />
              <h2 className="text-sm font-bold text-gray-900">Floor Plan</h2>
            </div>
            <Link to="/floor-map" className="flex items-center gap-1 text-[11px] text-green-600 hover:text-green-700 font-semibold">
              View Map <ArrowRight size={10} />
            </Link>
          </div>

          {/* Section tabs */}
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {sections.map(s => (
              <button
                key={s}
                onClick={() => setFloorFilter(s)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all border',
                  floorFilter === s
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-500 border-[#e5e7e0] hover:border-gray-300'
                )}
              >
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>

          {/* Table grid */}
          {filteredTables.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-xs">
              No tables found. Add tables in Edit Layout.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredTables.map(t => {
                const cfg = TABLE_STATUS_COLORS[t.status] ?? TABLE_STATUS_COLORS.free;
                return (
                  <Link
                    key={t._id}
                    to="/floor-map"
                    className={cn(
                      'flex flex-col items-center justify-center w-16 h-16 rounded-xl border-2 transition-all hover:scale-105 active:scale-95',
                      cfg.bg
                    )}
                  >
                    <span className="text-[11px] font-black leading-tight">{t.name || `T${t.number}`}</span>
                    {t.status === 'occupied' && (
                      <span className="text-[9px] font-semibold opacity-70 mt-0.5">Active</span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-4 flex-wrap mt-3 pt-3 border-t border-[#e5e7e0]">
            {Object.entries(TABLE_STATUS_COLORS).map(([key, cfg]) => (
              <div key={key} className="flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full shrink-0', cfg.dot)} />
                <span className="text-[10px] text-gray-500 capitalize">{cfg.label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
