import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  PenLine, RefreshCw, CalendarDays, ChevronDown, Users, Clock,
  X, Phone, ShoppingCart, ArrowRight, Layers,
} from 'lucide-react';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

/* ── Status palette ── */
const S = {
  free:     { bg: '#f0fdf4', border: '#86efac', badge: '#22c55e', text: '#16a34a', chair: '#bbf7d0', label: 'Free' },
  occupied: { bg: '#fff7ed', border: '#fdba74', badge: '#f97316', text: '#ea580c', chair: '#fed7aa', label: 'Occupied' },
  booked:   { bg: '#eff6ff', border: '#93c5fd', badge: '#3b82f6', text: '#2563eb', chair: '#bfdbfe', label: 'Booked' },
  reserved: { bg: '#faf5ff', border: '#c4b5fd', badge: '#a855f7', text: '#7c3aed', chair: '#ddd6fe', label: 'Reserved' },
};

/* ── Chair positions around table ── */
function chairPositions(shape, capacity, w, h) {
  const r = 5, gap = 3, chairs = [];
  if (shape === 'round') {
    const cx = w / 2, cy = h / 2, tr = w / 2;
    for (let i = 0; i < capacity; i++) {
      const a = (2 * Math.PI * i) / capacity - Math.PI / 2;
      chairs.push({ x: cx + (tr + r + gap) * Math.cos(a), y: cy + (tr + r + gap) * Math.sin(a) });
    }
  } else if (shape === 'rectangle') {
    const perSide = Math.ceil(capacity / 2);
    for (let i = 0; i < perSide && chairs.length < capacity; i++)
      chairs.push({ x: w * (i + 1) / (perSide + 1), y: -(r + gap) });
    for (let i = 0; i < perSide && chairs.length < capacity; i++)
      chairs.push({ x: w * (i + 1) / (perSide + 1), y: h + r + gap });
  } else {
    const sides = [
      { x: w / 2, y: -(r + gap) },
      { x: w + r + gap, y: h / 2 },
      { x: w / 2, y: h + r + gap },
      { x: -(r + gap), y: h / 2 },
    ];
    for (let i = 0; i < capacity; i++) chairs.push(sides[i % 4]);
  }
  return chairs;
}

/* ── Table dimensions ── */
function dims(shape) {
  if (shape === 'round')     return { w: 44, h: 44 };
  if (shape === 'rectangle') return { w: 80, h: 44 };
  return { w: 48, h: 48 };
}

/* ── Single table SVG ── */
function TableSVG({ table, isSelected, onSelect, onHover }) {
  const st   = S[table.status] || S.free;
  const { w, h } = dims(table.shape);
  const rx   = table.shape === 'round' ? w / 2 : 6;
  const ch   = chairPositions(table.shape, table.capacity, w, h);

  return (
    <g
      transform={`translate(${table.position?.x ?? 50}, ${table.position?.y ?? 50})`}
      onClick={() => onSelect(table)}
      onMouseEnter={() => onHover(table)}
      onMouseLeave={() => onHover(null)}
      style={{ cursor: 'pointer' }}
    >
      {/* Chairs */}
      {ch.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r={5} fill={st.chair} stroke={st.border} strokeWidth={0.8} />
      ))}

      {/* Table body */}
      <rect x={0} y={0} width={w} height={h} rx={rx} fill={st.bg} stroke={st.border} strokeWidth={isSelected ? 2.5 : 1.5} />

      {/* Selection ring */}
      {isSelected && (
        <rect x={-3} y={-3} width={w + 6} height={h + 6} rx={rx + 3}
          fill="none" stroke={st.badge} strokeWidth={1.5} strokeDasharray="4,2" opacity={0.5} />
      )}

      {/* Number badge */}
      <circle cx={12} cy={12} r={9} fill={st.badge} />
      <text x={12} y={15.5} textAnchor="middle" fill="#fff" fontSize={8} fontWeight="700">{table.number}</text>

      {/* Capacity */}
      <text x={w / 2} y={h / 2 + 3} textAnchor="middle" fill={st.text} fontSize={9} fontWeight="600">
        {table.capacity}p
      </text>
    </g>
  );
}

/* ── Tooltip ── */
function Tooltip({ table, svgRef }) {
  if (!table || !svgRef.current) return null;
  const st = S[table.status] || S.free;
  const { w } = dims(table.shape);
  const px = (table.position?.x ?? 0) + w / 2;
  const py = (table.position?.y ?? 0) - 12;

  return (
    <g transform={`translate(${px}, ${py})`} style={{ pointerEvents: 'none' }}>
      <rect x={-60} y={-40} width={120} height={38} rx={8} fill="#fff" stroke="#e5e7e0"
        filter="url(#shadow)" />
      <text x={0} y={-24} textAnchor="middle" fill="#374151" fontSize={9} fontWeight="700">
        Table {table.number} · {table.capacity}p
      </text>
      <text x={0} y={-12} textAnchor="middle" fill={st.text} fontSize={8} fontWeight="600">
        {st.label}
      </text>
    </g>
  );
}

/* ── Detail panel (right side) ── */
function DetailPanel({ table, onClose, onStatusChange }) {
  if (!table) return null;
  const st = S[table.status] || S.free;

  return (
    <div className="w-64 shrink-0 bg-white border-l border-[#e5e7e0] flex flex-col overflow-y-auto animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7e0]">
        <h3 className="text-sm font-semibold text-gray-900">Table {table.number}</h3>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-md text-gray-400"><X size={14} /></button>
      </div>

      {/* Quick stats */}
      <div className="p-4 space-y-3">
        <div className="flex gap-2">
          <div className="flex-1 bg-gray-50 rounded-xl p-2.5">
            <p className="text-[10px] text-gray-400 mb-0.5">Seats</p>
            <p className="text-sm font-bold text-gray-900 flex items-center gap-1"><Users size={12} className="text-gray-400" /> {table.capacity}</p>
          </div>
          <div className="flex-1 bg-gray-50 rounded-xl p-2.5">
            <p className="text-[10px] text-gray-400 mb-0.5">Section</p>
            <p className="text-sm font-bold text-gray-900 capitalize">{table.section}</p>
          </div>
        </div>
        <div className="rounded-xl p-2.5" style={{ backgroundColor: st.bg, borderColor: st.border, border: '1px solid' }}>
          <p className="text-[10px]" style={{ color: st.text }}>Current status</p>
          <p className="text-sm font-bold capitalize mt-0.5" style={{ color: st.text }}>{st.label}</p>
        </div>

        {/* Shape info */}
        <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl p-2.5">
          <span className="capitalize">{table.shape}</span> shape
          <span className="mx-auto" />
          <span>#{table.number}</span>
        </div>
      </div>

      {/* Status changer */}
      <div className="px-4 pb-4">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Change Status</p>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(S).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => onStatusChange(table._id, key)}
              disabled={key === table.status}
              className="px-2.5 py-2 rounded-lg text-xs font-semibold capitalize border transition-all
                         disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 active:scale-95"
              style={{ borderColor: cfg.border, color: cfg.text, backgroundColor: cfg.bg }}
            >
              <span className="w-2 h-2 rounded-full inline-block mr-1" style={{ backgroundColor: cfg.badge }} />
              {cfg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="px-4 pb-4 space-y-1.5 mt-auto border-t border-[#e5e7e0] pt-4">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Quick Actions</p>
        <Link to="/orders"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-gray-700 font-medium hover:bg-gray-50 border border-[#e5e7e0] transition-colors">
          <ShoppingCart size={13} className="text-gray-400" />
          View orders
          <ArrowRight size={11} className="ml-auto text-gray-300" />
        </Link>
        <Link to="/bookings"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-gray-700 font-medium hover:bg-gray-50 border border-[#e5e7e0] transition-colors">
          <CalendarDays size={13} className="text-gray-400" />
          View bookings
          <ArrowRight size={11} className="ml-auto text-gray-300" />
        </Link>
      </div>
    </div>
  );
}

/* ═══════════════ MAIN COMPONENT ═══════════════ */
export default function FloorMap() {
  const [tables,    setTables]    = useState([]);
  const [floors,    setFloors]    = useState([]);
  const [activeFloorKey, setActiveFloorKey] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [view,      setView]      = useState('2d');
  const [selected,  setSelected]  = useState(null);
  const [hovered,   setHovered]   = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter,  setStatusFilter]  = useState('all');
  const svgRef  = useRef(null);
  const { socket } = useSocket() || {};

  /* ── Fetch floors + tables ── */
  const fetchData = async () => {
    setLoading(true);
    try {
      const [floorsRes, tablesRes] = await Promise.all([
        api.get('/floors'),
        api.get('/tables'),
      ]);
      const floorData = floorsRes.data.data;
      setFloors(floorData);
      setTables(tablesRes.data.data);
      if (!activeFloorKey && floorData.length > 0) setActiveFloorKey(floorData[0].key);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (!socket) return;
    const handler = ({ tableId, status }) => {
      setTables(prev => prev.map(t => t._id === tableId ? { ...t, status } : t));
      if (selected?._id === tableId) setSelected(prev => prev ? { ...prev, status } : null);
    };
    socket.on('tableStatusChanged', handler);
    return () => socket.off('tableStatusChanged', handler);
  }, [socket, selected]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/tables/${id}/status`, { status });
      setTables(prev => prev.map(t => t._id === id ? { ...t, status } : t));
      setSelected(prev => prev?._id === id ? { ...prev, status } : prev);
      toast.success(`Table updated → ${S[status].label}`);
    } catch { toast.error('Update failed'); }
  };

  /* ── Active floor data ── */
  const activeFloor = floors.find(f => f.key === activeFloorKey);
  const zones = activeFloor?.zones || [];
  const floorTables = tables.filter(t => t.floor === activeFloorKey);

  const filtered = floorTables.filter(t => {
    if (sectionFilter !== 'all' && t.section !== sectionFilter) return false;
    if (statusFilter  !== 'all' && t.status  !== statusFilter)  return false;
    return true;
  });

  const counts = floorTables.reduce((acc, t) => { acc[t.status] = (acc[t.status] || 0) + 1; return acc; }, {});
  const sections = zones.map(z => z.key);
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="flex h-full animate-fade-in -m-5" style={{ height: 'calc(100vh - 64px)' }}>
      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center gap-3 px-5 py-3 bg-white border-b border-[#e5e7e0] shrink-0 flex-wrap">
          <h1 className="text-base font-bold text-gray-900">Restaurant map</h1>

          {/* Floor tabs */}
          {floors.length > 0 && (
            <div className="flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
              {floors.map(f => (
                <button key={f.key} onClick={() => { setActiveFloorKey(f.key); setSectionFilter('all'); setSelected(null); }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    activeFloorKey === f.key ? 'bg-green-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}>
                  <Layers size={11} />
                  {f.name}
                </button>
              ))}
            </div>
          )}

          {/* Section filter */}
          <select value={sectionFilter} onChange={e => setSectionFilter(e.target.value)}
            className="text-xs bg-white border border-[#e5e7e0] rounded-lg px-2.5 py-1.5 text-gray-600">
            <option value="all">All sections</option>
            {sections.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
          </select>

          {/* Status filter */}
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-[#e5e7e0] rounded-lg px-2.5 py-1.5 text-gray-600">
            <option value="all">All status</option>
            {Object.entries(S).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-50 border border-[#e5e7e0] px-2.5 py-1.5 rounded-lg">
            <CalendarDays size={12} /> {today}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* Tab toggle */}
            <div className="flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
              {[['2d', '2D plan'], ['calendar', 'Calendar']].map(([k, l]) => (
                <button key={k} onClick={() => setView(k)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    view === k ? 'bg-green-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}>{l}</button>
              ))}
            </div>
            <button onClick={fetchData}
              className="p-1.5 border border-[#e5e7e0] rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
              <RefreshCw size={14} />
            </button>
            <Link to="/floor-map/edit"
              className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-100 transition-colors">
              <PenLine size={12} /> Edit Layout
            </Link>
          </div>
        </div>

        {/* Canvas */}
        {view === '2d' ? (
          <div className="flex-1 overflow-auto p-5 bg-[#f5f5f0]">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <svg ref={svgRef} width="700" height="500" className="rounded-2xl bg-white border border-[#e5e7e0]"
                style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.06)', minWidth: 600 }}
                onClick={(e) => { if (e.target === e.currentTarget || e.target.tagName === 'rect' && e.target.dataset.zone) setSelected(null); }}>
                <defs>
                  <pattern id="vGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#f5f5f3" strokeWidth="0.5" />
                  </pattern>
                  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="1" stdDeviation="3" floodOpacity="0.1" />
                  </filter>
                </defs>

                {/* Base grid */}
                <rect width="700" height="500" fill="url(#vGrid)" rx="16" />

                {/* Section zones */}
                {zones.map(z => (
                  <g key={z.key}>
                    <rect data-zone="true" x={z.x} y={z.y} width={z.w} height={z.h} rx={10}
                      fill={sectionFilter !== 'all' && sectionFilter !== z.key ? '#fafafa' : z.color}
                      stroke="#e5e7e0" strokeWidth={0.6}
                      opacity={sectionFilter !== 'all' && sectionFilter !== z.key ? 0.4 : 1} />
                    <text x={z.x + 10} y={z.y + 16} fill="#b0b0a8" fontSize={8} fontWeight="700" letterSpacing="1.2">
                      {z.label.toUpperCase()}
                    </text>
                  </g>
                ))}

                {/* Tables */}
                {filtered.map(table => (
                  <TableSVG key={table._id} table={table}
                    isSelected={selected?._id === table._id}
                    onSelect={setSelected}
                    onHover={setHovered}
                  />
                ))}

                {/* Hover tooltip */}
                {hovered && hovered._id !== selected?._id && (
                  <Tooltip table={hovered} svgRef={svgRef} />
                )}
              </svg>
            )}

            {/* Legend */}
            <div className="flex items-center gap-5 mt-4 flex-wrap">
              {Object.entries(S).map(([key, cfg]) => (
                <div key={key} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: cfg.badge }} />
                  {cfg.label}
                  <span className="font-semibold text-gray-700">({counts[key] || 0})</span>
                </div>
              ))}
              <span className="text-xs text-gray-300 mx-2">|</span>
              <span className="text-xs text-gray-500">
                Total: <strong className="text-gray-700">{floorTables.length}</strong> tables
                · <strong className="text-gray-700">{floorTables.reduce((s, t) => s + t.capacity, 0)}</strong> seats
              </span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 bg-[#f5f5f0]">
            <div className="text-center space-y-2">
              <CalendarDays size={36} className="mx-auto text-gray-300" />
              <p className="font-medium text-gray-600">Calendar view coming soon</p>
              <p className="text-sm">See upcoming reservations by date and time.</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Right detail panel ── */}
      {selected && (
        <DetailPanel
          table={selected}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
