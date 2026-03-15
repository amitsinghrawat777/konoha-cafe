import { useState, useEffect, useCallback } from "react";
import { RefreshCw, TrendingUp, IndianRupee, ShoppingBag, Star } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import api from "../utils/api";

const COLORS = ["#f97316", "#3b82f6", "#22c55e", "#a855f7", "#ec4899"];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-gray-50 border border-[#e5e7e0] rounded-lg px-3 py-2 text-xs shadow-xl">
        <p className="text-gray-500 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-semibold">
            {p.name}: {p.name.toLowerCase().includes("revenue") ? `₹${p.value?.toLocaleString("en-IN")}` : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const [revenue, setRevenue] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, topRes, statsRes] = await Promise.all([
        api.get(`/dashboard/revenue?days=${days}`),
        api.get("/dashboard/top-items"),
        api.get("/dashboard/stats"),
      ]);
      setRevenue(revRes.data.data);
      setTopItems(topRes.data.data);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalRevenue = revenue.reduce((s, r) => s + r.revenue, 0);
  const totalOrders = revenue.reduce((s, r) => s + r.orders, 0);
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const bestDay = revenue.reduce((a, b) => (b.revenue > (a?.revenue || 0) ? b : a), null);

  // Pie data from top items
  const pieData = topItems.slice(0, 5).map((item, i) => ({
    name: item.name.length > 15 ? item.name.slice(0, 15) + "…" : item.name,
    value: item.totalQuantity,
  }));

  const summaryCards = [
    {
      label: `Revenue (${days}d)`, value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee, color: "text-orange-400", bg: "bg-orange-500/10",
    },
    {
      label: `Orders (${days}d)`, value: totalOrders,
      icon: ShoppingBag, color: "text-blue-400", bg: "bg-blue-500/10",
    },
    {
      label: "Avg Order Value", value: `₹${avgOrderValue.toLocaleString("en-IN")}`,
      icon: TrendingUp, color: "text-green-400", bg: "bg-green-500/10",
    },
    {
      label: "Best Day", value: bestDay?.date || "—",
      sub: bestDay ? `₹${bestDay.revenue.toLocaleString("en-IN")}` : "",
      icon: Star, color: "text-yellow-400", bg: "bg-yellow-500/10",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Reports & Analytics</h1>
          <p className="text-gray-400 text-sm mt-0.5">Konoha Cafe performance overview</p>
        </div>
        <div className="flex gap-2 items-center">
          <div className="flex gap-1 bg-gray-100 border border-[#e5e7e0] rounded-lg p-1">
            {[7, 14, 30].map((d) => (
              <button key={d} onClick={() => setDays(d)}
                className={`text-xs px-3 py-1 rounded-md transition-all ${days === d ? "bg-green-100 text-green-700" : "text-gray-400 hover:text-gray-700"}`}>
                {d}d
              </button>
            ))}
          </div>
          <button onClick={fetchData} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {summaryCards.map(({ label, value, sub, icon: Icon, color, bg }) => (
              <div key={label} className="stat-card">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">{label}</p>
                  <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center`}>
                    <Icon size={17} className={color} />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{value}</p>
                  {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
                </div>
              </div>
            ))}
          </div>

          {/* Revenue Area Chart */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-white mb-1">Revenue Trend</h3>
            <p className="text-xs text-gray-400 mb-4">Daily revenue for last {days} days</p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={revenue} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0ec" />
                <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#grad1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Orders Bar + Pie Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Orders Bar Chart */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-white mb-1">Daily Orders</h3>
              <p className="text-xs text-gray-400 mb-4">Order count per day</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenue} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0ec" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="orders" name="Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top Items Pie */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-white mb-1">Top Items Distribution</h3>
              <p className="text-xs text-gray-400 mb-4">By order quantity (30 days)</p>
              {pieData.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-gray-500 text-sm">No data yet</div>
              ) : (
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="55%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                        {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#16161f", border: "1px solid #2d2d3d", borderRadius: "8px", fontSize: "11px", color: "#e2e8f0" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-2">
                    {pieData.map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-gray-500 flex-1 truncate">{item.name}</span>
                        <span className="text-gray-700 font-medium">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top Items Table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e5e7e0]">
              <h3 className="text-sm font-semibold text-white">Top Performing Items (30 days)</h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e5e7e0]">
                  {["Rank", "Item", "Qty Sold", "Revenue"].map((h) => (
                    <th key={h} className="table-header px-5 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {topItems.length === 0 ? (
                  <tr><td colSpan={4} className="text-center text-gray-500 py-8 text-sm">No data yet</td></tr>
                ) : (
                  topItems.map((item, i) => (
                    <tr key={i} className="border-b border-[#e5e7e0] hover:bg-gray-50 transition-colors">
                      <td className="table-cell pl-5">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-yellow-500/20 text-yellow-400" : i === 1 ? "bg-slate-500/20 text-gray-700" : i === 2 ? "bg-orange-700/20 text-orange-600" : "text-gray-500"}`}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="table-cell font-medium text-white">{item.name}</td>
                      <td className="table-cell text-gray-700">{item.totalQuantity}</td>
                      <td className="table-cell font-semibold text-orange-400">₹{item.totalRevenue?.toLocaleString("en-IN")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
