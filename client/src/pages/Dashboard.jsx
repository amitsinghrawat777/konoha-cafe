import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, TrendingUp, TrendingDown, ArrowRight,
  RefreshCw, Clock, Timer, LayoutGrid,
} from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, Label,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

/* ── Mock data ─────────────────────────────────────────────── */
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
const STATUS_VARIANT = {
  active:           'warning',
  preparing:        'orange',
  served:           'info',
  'bill-requested': 'muted',
  completed:        'success',
  cancelled:        'destructive',
};

/* ── Sub-components ────────────────────────────────────────── */
function TrendChip({ value, unit = '%', suffix = 'vs last year', invert = false }) {
  if (value == null) return null;
  const positive = invert ? value <= 0 : value >= 0;
  return (
    <Badge variant={positive ? 'success' : 'destructive'}
      className="gap-1 text-[11px] px-2 py-0.5 font-semibold rounded-full w-fit">
      {positive ? <TrendingUp size={10}/> : <TrendingDown size={10}/>}
      {Math.abs(value)}{unit} {suffix}
    </Badge>
  );
}

function RushTooltip({ active, payload, label, chartType }) {
  if (!active || !payload?.length) return null;
  const fmt = v => chartType === 'Revenue'
    ? `₹${(v * 750).toLocaleString('en-IN')}` : `${v} orders`;
  return (
    <div className="bg-white border border-[#e5e7e0] rounded-xl px-3 py-2.5 shadow-lg text-xs">
      <p className="text-gray-500 font-medium mb-1.5">{label}</p>
      <div className="flex items-center gap-2 mb-1">
        <span className="w-2.5 h-2.5 rounded-sm bg-[#4ade80] shrink-0"/>
        <span className="text-gray-500">This year</span>
        <span className="ml-auto font-bold text-gray-900">{fmt(payload[0]?.value ?? 0)}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-sm bg-[#d1fae5] border border-[#a7f3d0] shrink-0"/>
        <span className="text-gray-500">Last year</span>
        <span className="ml-auto font-bold text-gray-900">{fmt(payload[1]?.value ?? 0)}</span>
      </div>
    </div>
  );
}

function DonutLabel({ viewBox }) {
  const { cx, cy } = viewBox;
  return (
    <g>
      <text x={cx} y={cy - 7} textAnchor="middle" fill="#1a1a1a" fontSize="13" fontWeight="700">
        ₹2,38,539
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" fill="#9ca3af" fontSize="10">
        Total
      </text>
    </g>
  );
}

/* ── Main Dashboard ────────────────────────────────────────── */
export default function Dashboard() {
  const [stats,        setStats]        = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeDay,    setActiveDay]    = useState(new Date().getDay());
  const [chartType,    setChartType]    = useState('Hours');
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
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => {
    if (!socket) return;
    const evs = ['orderCreated','orderUpdated','tableStatusChanged','bookingCreated'];
    evs.forEach(e => socket.on(e, fetchAll));
    return () => evs.forEach(e => socket.off(e, fetchAll));
  }, [socket, fetchAll]);

  const rushData    = RUSH_BY_DAY[activeDay] ?? RUSH_BY_DAY[0];
  const yFmt        = v => chartType === 'Revenue' ? `₹${((v*750)/1000).toFixed(0)}k` : `${v}`;
  const ts          = stats?.tableStats ?? {};
  const totalTables = Object.values(ts).reduce((a,b) => a+b, 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin"/>
    </div>
  );

  return (
    <div className="space-y-4 animate-slide-up">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-0.5">
            {new Date().toLocaleDateString('en-IN',{ weekday:'long', day:'numeric', month:'long', year:'numeric' })}
          </p>
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAll} className="gap-1.5 text-xs h-8">
          <RefreshCw size={11}/> Refresh
        </Button>
      </div>

      {/* ── 5 KPI Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">

        {/* Revenue */}
        <Card className="hover:shadow-card-hover hover:border-[#d1d5db] transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Revenue</CardDescription>
              <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center">
                <IndianRupee size={14} className="text-green-600"/>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <p className="text-[22px] font-bold text-gray-900 leading-none">₹2,38,539</p>
            <p className="text-[11px] text-gray-400">This financial year</p>
            <TrendChip value={12}/>
          </CardContent>
        </Card>

        {/* Avg Bill */}
        <Card className="hover:shadow-card-hover hover:border-[#d1d5db] transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Average Bill</CardDescription>
              <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
                <TrendingUp size={14} className="text-blue-500"/>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <p className="text-[22px] font-bold text-gray-900 leading-none">₹879</p>
            <p className="text-[11px] text-gray-400">Per table per visit</p>
            <TrendChip value={-3}/>
          </CardContent>
        </Card>

        {/* Avg Stay */}
        <Card className="hover:shadow-card-hover hover:border-[#d1d5db] transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Avg Stay</CardDescription>
              <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">
                <Timer size={14} className="text-purple-500"/>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <p className="text-[22px] font-bold text-gray-900 leading-none">2h 15m</p>
            <p className="text-[11px] text-gray-400">Average per booking</p>
            <TrendChip value={-10} unit="min" invert/>
          </CardContent>
        </Card>

        {/* Avg Occupied */}
        <Card className="hover:shadow-card-hover hover:border-[#d1d5db] transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Avg Occupied</CardDescription>
              <div className="w-8 h-8 bg-[#22c55e]/10 rounded-xl flex items-center justify-center">
                <LayoutGrid size={14} className="text-[#16a34a]"/>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <p className="text-[22px] font-bold text-gray-900 leading-none">35 tables</p>
            <p className="text-[11px] text-gray-400">During peak hours</p>
            <TrendChip value={6} unit=" tables"/>
          </CardContent>
        </Card>

        {/* Bookings donut */}
        <Card className="hover:shadow-card-hover hover:border-[#d1d5db] transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Bookings</CardDescription>
              <Clock size={13} className="text-gray-400"/>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 shrink-0">
                <PieChart width={56} height={56}>
                  <Pie data={BOOKING_DONUT} dataKey="value" cx={28} cy={28}
                    innerRadius={18} outerRadius={26} paddingAngle={2} startAngle={90} endAngle={-270}>
                    {BOOKING_DONUT.map((d,i) => <Cell key={i} fill={d.color} stroke="transparent"/>)}
                  </Pie>
                </PieChart>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-gray-900">277</span>
                </div>
              </div>
              <div className="space-y-1.5 min-w-0">
                {[{ label:'App', val:223, color:'bg-green-500' }, { label:'In-house', val:42, color:'bg-gray-300' }].map(r => (
                  <div key={r.label} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${r.color} shrink-0`}/>
                    <span className="text-[11px] text-gray-500 truncate">{r.label}</span>
                    <span className="text-[11px] font-bold text-gray-900 ml-auto">{r.val}</span>
                  </div>
                ))}
              </div>
            </div>
            <TrendChip value={18} unit=" bookings"/>
          </CardContent>
        </Card>
      </div>

      {/* ── Charts row ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">

        {/* Rush Hours — 3 cols */}
        <Card className="xl:col-span-3">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Rush Hours</CardTitle>
                <CardDescription className="mt-0.5">Order volume comparison by hour</CardDescription>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {/* Day tabs */}
                <div className="flex items-center bg-gray-100 border border-[#e5e7e0] rounded-xl p-0.5 gap-0.5">
                  {DAYS_LABELS.map((d, i) => (
                    <button key={i} onClick={() => setActiveDay(i)}
                      className={cn(
                        "w-7 h-7 rounded-[8px] text-[11px] font-bold transition-all",
                        activeDay === i ? "bg-green-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-600"
                      )}>
                      {d}
                    </button>
                  ))}
                </div>
                {/* Type select */}
                <Select value={chartType} onValueChange={setChartType}>
                  <SelectTrigger className="h-8 w-[100px] text-xs">
                    <SelectValue/>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Hours">Hours</SelectItem>
                    <SelectItem value="Revenue">Revenue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Legend */}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#4ade80]"/>
                <span className="text-[11px] text-gray-500">Current year</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#d1fae5] border border-[#a7f3d0]"/>
                <span className="text-[11px] text-gray-500">Previous year</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={rushData} margin={{ top:2, right:2, left:-20, bottom:0 }}
                barCategoryGap="28%" barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false}/>
                <XAxis dataKey="hour" tick={{ fill:'#9ca3af', fontSize:10 }} axisLine={false} tickLine={false}/>
                <YAxis tickFormatter={yFmt} tick={{ fill:'#9ca3af', fontSize:10 }} axisLine={false} tickLine={false} width={36}/>
                <Tooltip content={<RushTooltip chartType={chartType}/>} cursor={{ fill:'rgba(22,163,74,0.04)' }}/>
                <Bar dataKey="cur"  radius={[3,3,0,0]} fill="#4ade80" maxBarSize={18}/>
                <Bar dataKey="prev" radius={[3,3,0,0]} fill="#d1fae5" maxBarSize={18}/>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue by Categories — 2 cols */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue by Categories</CardTitle>
            <CardDescription>Share of total revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="relative shrink-0" style={{ width:150, height:150 }}>
                <PieChart width={150} height={150}>
                  <Pie data={CAT_DATA} dataKey="pct" cx={75} cy={75}
                    innerRadius={46} outerRadius={68} paddingAngle={2}
                    startAngle={90} endAngle={-270} stroke="transparent">
                    {CAT_DATA.map((d,i) => (
                      <Cell key={i} fill={d.color}
                        opacity={hoveredCat === null || hoveredCat === i ? 1 : 0.25}/>
                    ))}
                    <Label content={({ viewBox }) => <DonutLabel viewBox={viewBox}/>} position="center"/>
                  </Pie>
                </PieChart>
              </div>
              <div className="flex-1 space-y-1 min-w-0">
                {CAT_DATA.map((cat, i) => (
                  <div key={cat.name}
                    onMouseEnter={() => setHoveredCat(i)}
                    onMouseLeave={() => setHoveredCat(null)}
                    className={cn(
                      "flex items-center gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors",
                      hoveredCat === i ? "bg-gray-100" : "hover:bg-gray-50"
                    )}>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background:cat.color }}/>
                    <span className="text-[11px] text-gray-500 flex-1 truncate">{cat.name}</span>
                    <span className="text-[11px] font-bold text-gray-900 shrink-0">{cat.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Bottom row ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">

        {/* Live Tables */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Live Tables</CardTitle>
                <CardDescription className="mt-0.5">{totalTables || 20} tables total</CardDescription>
              </div>
              <Link to="/floor-map"
                className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium transition-colors">
                View map <ArrowRight size={11}/>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label:'Free',     val: ts.free     ?? 0, bg:'bg-[#22c55e]/10', color:'text-[#16a34a]' },
                { label:'Occupied', val: ts.occupied ?? 0, bg:'bg-orange-100',   color:'text-orange-600' },
                { label:'Booked',   val: ts.booked   ?? 0, bg:'bg-blue-100',     color:'text-blue-600'  },
                { label:'Reserved', val: ts.reserved ?? 0, bg:'bg-purple-100',   color:'text-purple-600'},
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
                    style={{ width:`${((ts.occupied??0)/totalTables)*100}%` }}/>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card className="xl:col-span-2 overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription className="mt-0.5">Latest transactions</CardDescription>
              </div>
              <Link to="/orders"
                className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium transition-colors">
                All orders <ArrowRight size={11}/>
              </Link>
            </div>
          </CardHeader>
          <Separator/>
          <Table>
            <TableHeader>
              <TableRow>
                {['Order #','Table','Amount','Status','Time'].map(h => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-gray-400">
                    No orders yet — run the seed script to add sample data
                  </TableCell>
                </TableRow>
              ) : recentOrders.map(order => (
                <TableRow key={order._id}>
                  <TableCell className="font-mono text-[11px] text-gray-400">
                    {order.orderNumber ?? `#${order._id.slice(-4).toUpperCase()}`}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-lg">
                      T-{String(order.tableNumber ?? '?').padStart(2,'0')}
                    </span>
                  </TableCell>
                  <TableCell className="font-bold text-gray-900">
                    ₹{(order.total ?? 0).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[order.status] ?? 'muted'} className="capitalize text-[11px]">
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock size={10}/>
                      {new Date(order.createdAt).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

    </div>
  );
}
