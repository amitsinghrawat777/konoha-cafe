import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, TrendingUp, TrendingDown, ArrowRight,
  RefreshCw, Clock, Timer, LayoutGrid, ChevronDown,
} from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, Label,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

/* ═══════════════════════════════════════════════════════════
   MOCK DATA
═══════════════════════════════════════════════════════════ */
const HOURS = ['10am','11am','12pm','1pm','2pm','3pm','4pm','5pm','6pm','7pm','8pm','9pm','10pm'];
const mkDay = p => HOURS.map((hour, i) => ({ hour, cur: p[i], prev: Math.round(p[i] * 0.84) }));

const RUSH_BY_DAY = [
  mkDay([14,22,40,54,46,29,21,29,49,68,76,58,36]),
  mkDay([ 6,11,22,34,29,17,13,19,31,44,52,40,22]),
  mkDay([ 7,13,26,38,32,19,14,22,34,50,58,46,26]),
  mkDay([ 8,14,28,42,35,20,16,24,38,56,62,50,28]),
  mkDay([ 8,15,30,44,37,21,16,25,40,58,64,52,30]),
  mkDay([12,19,36,50,43,26,20,28,46,66,74,56,34]),
  mkDay([16,24,42,56,48,32,24,32,52,72,80,62,40]),
];

const CAT_DATA = [
  { name: 'Ramen',          pct: 25, color: '#f97316' },
  { name: 'Hot Drinks',     pct: 18, color: '#f59e0b' },
  { name: 'Sushi',          pct: 15, color: '#3b82f6' },
  { name: 'Anime Specials', pct: 12, color: '#a855f7' },
  { name: 'Cold Drinks',    pct: 10, color: '#22d3ee' },
  { name: 'Desserts',       pct:  8, color: '#ec4899' },
  { name: 'Others',         pct: 12, color: '#9ca3af' },
];

const BOOKING_DONUT = [
  { name: 'App',      value: 223, color: '#16a34a' },
  { name: 'In-house', value:  42, color: '#e5e7e0' },
];

const DAYS_LABELS = ['S','M','T','W','T','F','S'];

const STATUS_CLS = {
  active:           'badge-pending',
  preparing:        'badge-preparing',
  served:           'badge-served',
  'bill-requested': 'badge-ready',
  completed:        'badge-completed',
  cancelled:        'badge-cancelled',
};

/* ═══════════════════════════════════════════════════════════
   SUB-COMPONENTS
═══════════════════════════════════════════════════════════ */

function Trend({ value, unit = '%', suffix = 'vs last year', invertColor = false }) {
  if (value === undefined || value === null) return null;
  const positive = invertColor ? value <= 0 : value >= 0;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full w-fit
      ${positive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
      {positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
      {Math.abs(value)}{unit} {suffix}
    </span>
  );
}

function KpiCard({ label, value, sub, icon: Icon, iconBg, iconColor, trend, trendUnit, trendSuffix, invertTrend, children }) {
  return (
    <div className="card p-4 flex flex-col gap-3 hover:border-[#d1d5db] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
        <div className={`w-8 h-8 ${iconBg} rounded-xl flex items-center justify-center shrink-0`}>
          <Icon size={14} className={iconColor} />
        </div>
      </div>
      <div>
        <p className="text-[22px] font-bold text-gray-900 leading-none tracking-tight">{value}</p>
        {sub && <p className="text-[11px] text-gray-400 mt-1">{sub}</p>}
      </div>
      {children ?? (
        <Trend value={trend} unit={trendUnit} suffix={trendSuffix} invertColor={invertTrend} />
      )}
    </div>
  );
}

function RushTooltip({ active, payload, label, chartType }) {
  if (!active || !payload?.length) return null;
  const fmt = v => chartType === 'Revenue'
    ? `₹${(v * 750).toLocaleString('en-IN')}`
    : `${v} orders`;
  return (
    <div className="bg-white border border-[#e5e7e0] rounded-xl px-3 py-2.5 shadow-lg text-xs">
      <p className="text-gray-500 font-medium mb-1.5">{label}</p>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-2 h-2 rounded-full bg-[#4ade80] shrink-0" />
        <span className="text-gray-500">This year:</span>
        <span className="text-gray-900 font-bold">{fmt(payload[0]?.value ?? 0)}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#d1fae5] border border-[#a7f3d0] shrink-0" />
        <span className="text-gray-500">Last year:</span>
        <span className="text-gray-900 font-bold">{fmt(payload[1]?.value ?? 0)}</span>
      </div>
    </div>
  );
}

function DonutCenter({ viewBox, total }) {
  const { cx, cy } = viewBox;
  return (
    <g>
      <text x={cx} y={cy - 7} textAnchor="middle" fill="#1a1a1a" fontSize="13" fontWeight="700">
        {total}
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" fill="#9ca3af" fontSize="10">
        Total
      </text>
    </g>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN DASHBOARD
═══════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const [stats,        setStats]        = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeDay,    setActiveDay]    = useState(new Date().getDay());
  const [chartType,    setChartType]    = useState('Hours');
  const [typeOpen,     setTypeOpen]     = useState(false);
  const [hoveredCat,   setHoveredCat]   = useState(null);
  const { socket } = useSocket() || {};

  const fetchAll = useCallback(async () => {
    try {
      const [sRes, oRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/orders?limit=8'),
      ]);
      setStats(sRes.data.data);
      setRecentOrders(oRes.data.data?.slice(0, 8) ?? []);
    } catch (err) {
      console.error('Dashboard fetch:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    if (!socket) return;
    const events = ['orderCreated','orderUpdated','tableStatusChanged','bookingCreated'];
    events.forEach(e => socket.on(e, fetchAll));
    return () => events.forEach(e => socket.off(e, fetchAll));
  }, [socket, fetchAll]);

  const rushData = RUSH_BY_DAY[activeDay] ?? RUSH_BY_DAY[0];
  const yFmt = v => chartType === 'Revenue' ? `₹${((v * 750) / 1000).toFixed(0)}k` : `${v}`;

  const ts          = stats?.tableStats ?? {};
  const totalTables = Object.values(ts).reduce((a, b) => a + b, 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-4 animate-slide-up">

      {/* ── Page header ────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-0.5">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
        </div>
        <button onClick={fetchAll} className="btn-secondary text-xs gap-1.5 py-1.5">
          <RefreshCw size={11} /> Refresh
        </button>
      </div>

      {/* ── 5 KPI Cards ────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">

        <KpiCard
          label="Revenue"
          value="₹2,38,539"
          sub="This financial year"
          icon={IndianRupee}
          iconBg="bg-green-100"
          iconColor="text-green-600"
          trend={12} trendUnit="%" trendSuffix="vs last year"
        />
        <KpiCard
          label="Average Bill"
          value="₹879"
          sub="Per table per visit"
          icon={TrendingUp}
          iconBg="bg-blue-100"
          iconColor="text-blue-500"
          trend={-3} trendUnit="%" trendSuffix="vs last year"
        />
        <KpiCard
          label="Avg Stay"
          value="2h 15min"
          sub="Average per booking"
          icon={Timer}
          iconBg="bg-purple-100"
          iconColor="text-purple-500"
          trend={-10} trendUnit="min" trendSuffix="vs last year"
          invertTrend
        />
        <KpiCard
          label="Avg Occupied"
          value="35 tables"
          sub="During peak hours"
          icon={LayoutGrid}
          iconBg="bg-[#22c55e]/10"
          iconColor="text-[#16a34a]"
          trend={6} trendUnit=" tables" trendSuffix="vs last year"
        />

        {/* Bookings mini-donut */}
        <div className="card p-4 flex flex-col gap-3 hover:border-[#d1d5db] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Bookings</span>
            <Clock size={13} className="text-gray-400" />
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 shrink-0">
              <PieChart width={56} height={56}>
                <Pie data={BOOKING_DONUT} dataKey="value" cx={28} cy={28}
                  innerRadius={18} outerRadius={26} paddingAngle={2} startAngle={90} endAngle={-270}>
                  {BOOKING_DONUT.map((d, i) => (
                    <Cell key={i} fill={d.color} stroke="transparent" />
                  ))}
                </Pie>
              </PieChart>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-bold text-gray-900">277</span>
              </div>
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                <span className="text-[11px] text-gray-500 truncate">App</span>
                <span className="text-[11px] font-bold text-gray-900 ml-auto">223</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" />
                <span className="text-[11px] text-gray-500 truncate">In-house</span>
                <span className="text-[11px] font-bold text-gray-900 ml-auto">42</span>
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full w-fit
            bg-green-100 text-green-700">
            <TrendingUp size={10} /> 18 vs last year
          </span>
        </div>
      </div>

      {/* ── Charts row ─────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">

        {/* Rush Hours */}
        <div className="xl:col-span-3 card p-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Rush Hours</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Order volume comparison by hour</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/* Day tabs */}
              <div className="flex items-center bg-gray-100 border border-[#e5e7e0] rounded-xl p-0.5 gap-0.5">
                {DAYS_LABELS.map((d, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveDay(i)}
                    className={`w-7 h-7 rounded-[8px] text-[11px] font-bold transition-all ${
                      activeDay === i
                        ? 'bg-green-600 text-white shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              {/* Type dropdown */}
              <div className="relative">
                <button
                  onClick={() => setTypeOpen(v => !v)}
                  className="flex items-center gap-1.5 bg-white border border-[#e5e7e0] text-gray-600
                             text-xs font-medium px-3 py-1.5 rounded-xl hover:border-[#d1d5db] transition-colors
                             shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                >
                  {chartType} <ChevronDown size={12} />
                </button>
                {typeOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7e0]
                                  rounded-xl shadow-lg z-20 overflow-hidden min-w-[90px]">
                    {['Hours','Revenue'].map(t => (
                      <button
                        key={t}
                        onClick={() => { setChartType(t); setTypeOpen(false); }}
                        className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
                          chartType === t
                            ? 'text-green-600 bg-green-50'
                            : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#4ade80]" />
              <span className="text-[11px] text-gray-500">Current year</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#d1fae5] border border-[#a7f3d0]" />
              <span className="text-[11px] text-gray-500">Previous year</span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={rushData} margin={{ top: 2, right: 2, left: -20, bottom: 0 }}
              barCategoryGap="28%" barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: '#9ca3af', fontSize: 10 }}
                axisLine={false} tickLine={false} />
              <YAxis tickFormatter={yFmt} tick={{ fill: '#9ca3af', fontSize: 10 }}
                axisLine={false} tickLine={false} width={36} />
              <Tooltip content={<RushTooltip chartType={chartType} />}
                cursor={{ fill: 'rgba(22,163,74,0.04)' }} />
              <Bar dataKey="cur"  radius={[3,3,0,0]} fill="#4ade80" maxBarSize={18} />
              <Bar dataKey="prev" radius={[3,3,0,0]} fill="#d1fae5" maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue by Categories */}
        <div className="xl:col-span-2 card p-5">
          <h3 className="text-sm font-bold text-gray-900">Revenue by Categories</h3>
          <p className="text-[11px] text-gray-400 mt-0.5 mb-4">Share of total revenue</p>

          <div className="flex items-center gap-4">
            <div className="relative shrink-0" style={{ width: 150, height: 150 }}>
              <PieChart width={150} height={150}>
                <Pie
                  data={CAT_DATA} dataKey="pct"
                  cx={75} cy={75}
                  innerRadius={46} outerRadius={68}
                  paddingAngle={2} startAngle={90} endAngle={-270}
                  stroke="transparent"
                >
                  {CAT_DATA.map((d, i) => (
                    <Cell key={i} fill={d.color}
                      opacity={hoveredCat === null || hoveredCat === i ? 1 : 0.25} />
                  ))}
                  <Label content={({ viewBox }) => (
                    <DonutCenter viewBox={viewBox} total="₹2,38,539" />
                  )} position="center" />
                </Pie>
              </PieChart>
            </div>

            {/* Legend */}
            <div className="flex-1 space-y-1.5 min-w-0">
              {CAT_DATA.map((cat, i) => (
                <div key={cat.name}
                  onMouseEnter={() => setHoveredCat(i)}
                  onMouseLeave={() => setHoveredCat(null)}
                  className={`flex items-center gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                    hoveredCat === i ? 'bg-gray-100' : 'hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: cat.color }} />
                  <span className="text-[11px] text-gray-500 flex-1 truncate">{cat.name}</span>
                  <span className="text-[11px] font-bold text-gray-900 shrink-0">{cat.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom row ─────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">

        {/* Live Tables */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Live Tables</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">{totalTables || 20} tables total</p>
            </div>
            <Link to="/floor-map" className="flex items-center gap-1 text-xs text-green-600
              hover:text-green-700 font-medium transition-colors">
              View map <ArrowRight size={11} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            {[
              { label: 'Free',     val: ts.free     ?? 0, bg: 'bg-[#22c55e]/10', color: 'text-[#16a34a]' },
              { label: 'Occupied', val: ts.occupied ?? 0, bg: 'bg-orange-100',   color: 'text-orange-600' },
              { label: 'Booked',   val: ts.booked   ?? 0, bg: 'bg-blue-100',     color: 'text-blue-600'  },
              { label: 'Reserved', val: ts.reserved ?? 0, bg: 'bg-purple-100',   color: 'text-purple-600'},
            ].map(({ label, val, bg, color }) => (
              <div key={label} className={`${bg} ${color} rounded-xl px-3 py-2.5 flex flex-col`}>
                <span className="text-[10px] font-semibold opacity-60 uppercase tracking-wide">{label}</span>
                <span className="text-xl font-bold mt-0.5">{val}</span>
              </div>
            ))}
          </div>

          {totalTables > 0 && (
            <div>
              <div className="flex items-center justify-between text-[10px] text-gray-400 mb-1.5">
                <span>Occupancy rate</span>
                <span className="text-gray-700 font-semibold">
                  {Math.round(((ts.occupied ?? 0) / totalTables) * 100)}%
                </span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full transition-all duration-700"
                  style={{ width: `${((ts.occupied ?? 0) / totalTables) * 100}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="xl:col-span-2 card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7e0]">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Recent Orders</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Latest transactions</p>
            </div>
            <Link to="/orders" className="flex items-center gap-1 text-xs text-green-600
              hover:text-green-700 font-medium transition-colors">
              All orders <ArrowRight size={11} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e5e7e0]/60">
                  {['Order #','Table','Amount','Status','Time'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-400 text-sm">
                      No orders yet — run the seed script to add sample data
                    </td>
                  </tr>
                ) : recentOrders.map(order => (
                  <tr key={order._id}
                    className="border-b border-[#e5e7e0]/50 hover:bg-gray-50/60 transition-colors">
                    <td className="table-cell font-mono text-[11px] text-gray-400">
                      {order.orderNumber ?? `#${order._id.slice(-4).toUpperCase()}`}
                    </td>
                    <td className="table-cell">
                      <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-lg">
                        T-{String(order.tableNumber ?? '?').padStart(2,'0')}
                      </span>
                    </td>
                    <td className="table-cell font-bold text-gray-900">
                      ₹{(order.total ?? 0).toLocaleString('en-IN')}
                    </td>
                    <td className="table-cell">
                      <span className={STATUS_CLS[order.status] ?? 'badge'}>{order.status}</span>
                    </td>
                    <td className="table-cell text-[11px] text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock size={10} />
                        {new Date(order.createdAt).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}
