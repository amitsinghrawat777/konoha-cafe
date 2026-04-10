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

/* ── Table status colours (Clinical Connoisseur) ── */
const TABLE_STATUS_COLORS = {
  free:     { bg: 'bg-[#ffffff] shadow-sm text-[#005c15]', dot: 'bg-[#1c6d25]',  label: 'Free'     },
  occupied: { bg: 'bg-[#fff7ed] shadow-sm text-[#9a3412]', dot: 'bg-[#ea580c]', label: 'Active'   },
  booked:   { bg: 'bg-[#eff6ff] shadow-sm text-[#1d4ed8]', dot: 'bg-[#3b82f6]', label: 'Booked'   },
  reserved: { bg: 'bg-[#faf5ff] shadow-sm text-[#6b21a8]', dot: 'bg-[#a855f7]', label: 'Reserved' },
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
  const [loading,     setLoading]     = useState(true);
  const [floorFilter, setFloorFilter] = useState('all');
  const [topFilter,   setTopFilter]   = useState('top-selling');
  const { socket } = useSocket() || {};

  const fetchAll = useCallback(async () => {
    try {
      const [sRes, tRes, mRes, iRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/tables'),
        api.get('/menu'),
        api.get('/inventory'),
      ]);
      setStats(sRes.data.data || sRes.data);
      setTables(tRes.data.data || tRes.data || []);
      setMenuItems(mRes.data.data || mRes.data || []);
      setInventory(iRes.data.data || iRes.data || []);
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

  /* Collection Summary — from backend weeklyCollection (Transaction records) */
  // dayIndex: 1=Sun, 2=Mon, 3=Tue, 4=Wed, 5=Thu, 6=Fri, 7=Sat
  const collData = (stats?.weeklyCollection ?? []).map((d, i) => ({
    day: SHORT_DAYS[d.dayIndex - 1] ?? SHORT_DAYS[i],
    cash:   d.cash   ?? 0,
    card:   d.card   ?? 0,
    upi:    d.upi    ?? 0,
    online: d.online ?? 0,
  }));
  const hasCollData = collData.some(d => d.cash + d.card + d.upi + d.online > 0);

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
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest mb-1.5 opacity-80">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="text-2xl font-manrope font-extrabold text-[#2d3432] tracking-tight">Dashboard</h1>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAll} className="gap-2 rounded-full px-4 text-xs font-bold border-[#dde4e1] text-[#4d626c] hover:text-[#2d3432]">
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      {/* Row 1: Stats + Collection + Stock */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">

        {/* Left KPI grid — 3 cols */}
        <div className="xl:col-span-3 grid grid-cols-2 gap-3">

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <IndianRupee size={15} className="text-[#1c6d25] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Revenue</span>
            </div>
            <p className="text-2xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">
              ₹{revenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <Users size={15} className="text-[#3b82f6] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Guests</span>
            </div>
            <p className="text-xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">
              {(ts.occupied ?? 0) * 4} <span className="text-xs font-inter font-semibold text-[#acb3b1] ml-1 uppercase">Pax</span>
            </p>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <TrendingUp size={15} className="text-[#8b5cf6] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Avg/Cover</span>
            </div>
            <p className="text-xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">₹{avgCover.toLocaleString('en-IN')}</p>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <LayoutGrid size={15} className="text-[#ea580c] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Occupied</span>
            </div>
            <p className="text-xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">{ts.occupied ?? 0}<span className="text-[#acb3b1]">/{totalTables}</span></p>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <RefreshCw size={15} className="text-[#0ea5e9] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Turn Ratio</span>
            </div>
            <p className="text-xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">{turnRatio}</p>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 shadow-[0_4px_16px_rgba(45,52,50,0.04)] hover:shadow-[0_8px_24px_rgba(45,52,50,0.06)] transition-all">
            <div className="flex items-center gap-2 mb-3 mt-1">
              <CheckCircle2 size={15} className="text-[#1c6d25] shrink-0" />
              <span className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest">Available</span>
            </div>
            <p className="text-xl font-manrope font-extrabold text-[#2d3432] leading-none mb-1">{ts.free ?? 0}</p>
          </div>

        </div>

        {/* Collection Summary — 5 cols */}
        <div className="xl:col-span-5 bg-[#ffffff] rounded-2xl p-6 shadow-[0_4px_16px_rgba(45,52,50,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-8 mt-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#cfe6f2] rounded-full flex items-center justify-center shrink-0">
                <CreditCard size={18} className="text-[#415660]" />
              </div>
              <div>
                <p className="text-base font-manrope font-extrabold text-[#2d3432]">Collection Summary</p>
                <p className="text-xs font-semibold text-[#59615f] mt-0.5">Payment breakdown</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {Object.entries(PAY_COLORS).map(([method, color]) => (
                <div key={method} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm" style={{ background: color }} />
                  <span className="text-xs font-bold text-[#59615f] capitalize">{method}</span>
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
        <div className="xl:col-span-4 bg-[#ffffff] rounded-2xl p-6 shadow-[0_4px_16px_rgba(45,52,50,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-6 mt-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#fd795a]/20 rounded-full flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="text-[#a73b21]" />
              </div>
              <div>
                <p className="text-base font-manrope font-extrabold text-[#2d3432]">Critical Stock</p>
                <p className="text-xs font-semibold text-[#59615f] mt-0.5">Below minimum level</p>
              </div>
            </div>
            <Link to="/inventory" className="text-xs font-bold text-[#1c6d25] hover:text-[#096119] transition-colors">See All</Link>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto">
            {lowStock.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 size={28} className="text-green-400 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No low stock alerts. All products are well stocked.</p>
              </div>
            ) : lowStock.map(item => (
              <Link
                key={item._id}
                to={`/inventory?highlight=${item._id}`}
                className="flex items-center justify-between p-2.5 bg-red-50 rounded-xl border border-red-100 hover:bg-red-100 hover:border-red-200 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{item.name}</p>
                  <p className="text-[10px] text-red-500 mt-0.5">
                    {item.quantity} {item.unit} · min: {item.minStock} {item.unit}
                  </p>
                </div>
                <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full shrink-0 ml-2">Low</span>
              </Link>
            ))}
          </div>
        </div>

      </div>

      {/* Row 2: Top Selling + Floor Plan */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">

        {/* Top Selling — 4 cols */}
        <div className="xl:col-span-4 bg-[#ffffff] rounded-2xl p-6 shadow-[0_4px_16px_rgba(45,52,50,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-5 mt-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#eaefec] rounded-full flex items-center justify-center shrink-0">
                <ShoppingBag size={18} className="text-[#415660]" />
              </div>
              <h2 className="text-base font-manrope font-extrabold text-[#2d3432]">Top Selling</h2>
            </div>
            <Select value={topFilter} onValueChange={setTopFilter}>
              <SelectTrigger className="h-8 w-[120px] text-xs font-semibold bg-[#eaefec] border-transparent rounded-full px-3 text-[#2d3432] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-transparent outline-none">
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
                <p className="text-xs font-semibold text-[#acb3b1]">No sales data for today.</p>
              </div>
            ) : topItems.map((item, i) => (
              <div key={item._id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f1f4f2] transition-colors">
                <span className="text-[10px] font-bold text-[#acb3b1] w-4 shrink-0">#{i + 1}</span>
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-sm" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-[#eaefec] flex items-center justify-center shrink-0">
                    <ShoppingBag size={14} className="text-[#acb3b1]" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#2d3432] truncate">{item.name}</p>
                  <p className="text-[10px] font-medium text-[#59615f]">{item.category?.name ?? 'Uncategorised'}</p>
                </div>
                <p className="text-sm font-bold text-[#2d3432] shrink-0">₹{(item.price ?? 0).toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Floor Plan — 8 cols */}
        <div className="xl:col-span-8 bg-[#ffffff] rounded-2xl p-6 shadow-[0_4px_16px_rgba(45,52,50,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-5 mt-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#eaefec] rounded-full flex items-center justify-center shrink-0">
                <LayoutGrid size={18} className="text-[#415660]" />
              </div>
              <div>
                <h2 className="text-base font-manrope font-extrabold text-[#2d3432]">Floor Plan</h2>
                <p className="text-xs font-semibold text-[#59615f] mt-0.5">Real-time table view</p>
              </div>
            </div>
            <Link to="/floor-map" className="flex items-center gap-1.5 text-xs text-[#1c6d25] font-bold hover:text-[#096119] transition-colors">
              View Map <ArrowRight size={12} />
            </Link>
          </div>

          {/* Section tabs */}
          <div className="flex items-center gap-1.5 flex-wrap mb-4 bg-[#f1f4f2] p-1 rounded-full w-fit max-w-full overflow-x-auto shadow-[inset_0_2px_4px_rgba(45,52,50,0.02)]">
            {sections.map(s => (
              <button
                key={s}
                onClick={() => setFloorFilter(s)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-[11px] font-bold capitalize transition-all shrink-0',
                  floorFilter === s
                    ? 'bg-gradient-to-b from-[#1c6d25] to-[#096119] text-white shadow-[0_4px_8px_rgba(28,109,37,0.2)]'
                    : 'bg-transparent text-[#4d626c] hover:text-[#2d3432] hover:bg-white/60'
                )}
              >
                {s === 'all' ? 'All Sections' : s}
              </button>
            ))}
          </div>

          {/* Table grid */}
          {filteredTables.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-[#acb3b1] text-xs font-semibold">
              No tables found. Add tables in Edit Layout.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5 p-2 -mx-2 items-start justify-start flex-1 overflow-y-auto">
              {filteredTables.map(t => {
                const cfg = TABLE_STATUS_COLORS[t.status] ?? TABLE_STATUS_COLORS.free;
                return (
                  <Link
                    key={t._id}
                    to="/floor-map"
                    className={cn(
                      'flex flex-col items-center justify-center w-16 h-16 rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98]',
                      cfg.bg
                    )}
                  >
                    <span className="text-xs font-manrope font-extrabold leading-tight">{t.name || `T${t.number}`}</span>
                    {t.status === 'occupied' && (
                      <span className="text-[9px] font-inter font-bold opacity-80 mt-0.5 tracking-tight uppercase">Active</span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-4 flex-wrap mt-4 pt-4 border-t border-[#dde4e1]">
            {Object.entries(TABLE_STATUS_COLORS).map(([key, cfg]) => (
              <div key={key} className="flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full shrink-0 shadow-sm', cfg.dot)} />
                <span className="text-[10px] font-bold text-[#59615f] capitalize">{cfg.label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
