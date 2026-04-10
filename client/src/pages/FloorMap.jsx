import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  PenLine, RefreshCw, CalendarDays, ChevronDown, Users, Clock,
  X, Phone, ShoppingCart, ArrowRight, Layers, ZoomIn, ZoomOut, Maximize2,
  Plus, Minus, Search, ChevronLeft, Trash2, Edit
} from 'lucide-react';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FixtureShape } from './FloorMapEdit';
import useViewport from '../hooks/useViewport';
import NewOrderModal from '../components/NewOrderModal';
import MpinModal from '../components/MpinModal';
import { needsMpinGate, isMpinSessionValid } from '../utils/permissions';

/* ── Status palette (Clinical Connoisseur) ── */
const S = {
  free:     { bg: '#ffffff', border: '#9df197', badge: '#1c6d25', text: '#005c15', chair: '#eaefec', label: 'Free' },
  occupied: { bg: '#fff7ed', border: '#fdba74', badge: '#ea580c', text: '#9a3412', chair: '#ffeed6', label: 'Occupied' },
  booked:   { bg: '#eff6ff', border: '#93c5fd', badge: '#3b82f6', text: '#1d4ed8', chair: '#dbeafe', label: 'Booked' },
  reserved: { bg: '#faf5ff', border: '#d8b4fe', badge: '#a855f7', text: '#6b21a8', chair: '#f3e8ff', label: 'Reserved' },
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
      <text x={12} y={15.5} textAnchor="middle" fill="#fff" fontSize={table.name && table.name.length > 2 ? 6 : 8} fontWeight="700">{table.name || table.number}</text>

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
      <rect x={-65} y={-45} width={130} height={42} rx={12} fill="rgba(248, 250, 248, 0.85)" stroke="rgba(255, 255, 255, 0.5)"
        style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }} filter="url(#shadow)" />
      <text x={0} y={-26} textAnchor="middle" fill="#2d3432" fontSize={10} fontFamily="Manrope" fontWeight="700">
        Table {table.name ? `${table.name} (#${table.number})` : table.number} · {table.capacity}p
      </text>
      <text x={0} y={-12} textAnchor="middle" fill={st.text} fontSize={8} fontFamily="Inter" fontWeight="600" letterSpacing="0.05em" textTransform="uppercase">
        {st.label}
      </text>
    </g>
  );
}

/* ── Detail panel (right side) ── */
function DetailPanel({ table, onClose, onStatusChange, onOpenOrderModal, role }) {
  if (!table) return null;
  return <InfoPanel table={table} onClose={onClose} onStatusChange={onStatusChange} onAddOrder={onOpenOrderModal} role={role} />;
}

function InfoPanel({ table, onClose, onStatusChange, onAddOrder, role }) {
  const st = S[table.status] || S.free;
  const canManage = role !== 'chef';
  const isOccupied = table.status === 'occupied';

  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    setActiveOrder(null);
    if (isOccupied) {
      api.get(`/orders?tableId=${table._id}&status=active`)
        .then(res => {
          if (res.data.data && res.data.data.length > 0) setActiveOrder(res.data.data[0]);
        });
    }
  }, [table._id, isOccupied]);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className="absolute inset-0 bg-black/20 animate-fade-in" 
        onClick={onClose} 
      />
      <div className="relative w-[340px] max-w-[90vw] bg-[#f8faf8] shadow-[0_0_40px_rgba(45,52,50,0.1)] flex flex-col h-full overflow-y-auto animate-slide-in p-2">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 rounded-t-2xl">
        <h3 className="text-lg font-manrope font-bold text-[#2d3432] tracking-tight">Table {table.name ? `${table.name} (#${table.number})` : table.number}</h3>
        <button onClick={onClose} className="p-1.5 hover:bg-[#dde4e1]/50 rounded-full text-[#59615f] transition-colors"><X size={16} /></button>
      </div>

      {/* Quick stats */}
      <div className="px-4 space-y-3 pb-4">
        <div className="flex gap-2.5">
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-[0_2px_8px_rgba(45,52,50,0.02)]">
            <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-[0.05em] mb-1">Seats</p>
            <p className="text-sm font-bold text-[#2d3432] flex items-center gap-1.5"><Users size={14} className="text-[#acb3b1]" /> {table.capacity}</p>
          </div>
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-[0_2px_8px_rgba(45,52,50,0.02)]">
            <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-[0.05em] mb-1">Section</p>
            <p className="text-sm font-bold text-[#2d3432] capitalize">{table.section}</p>
          </div>
        </div>
        <div className="rounded-2xl p-3" style={{ backgroundColor: st.bg, border: `1px solid ${st.border}` }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.05em]" style={{ color: st.text }}>Current status</p>
          <p className="text-sm font-bold capitalize mt-1" style={{ color: st.text }}>{st.label}</p>
        </div>

        {/* Shape info */}
        <div className="flex items-center gap-2 text-xs font-medium text-[#4d626c] bg-white rounded-2xl p-3 shadow-[0_2px_8px_rgba(45,52,50,0.02)]">
          <span className="capitalize">{table.shape}</span> shape
          <span className="mx-auto" />
          <span>#{table.number}</span>
        </div>
      </div>

      {/* Status changer */}
      {canManage && (
      <div className="px-4 pb-4 mt-2">
        <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-[0.05em] mb-2.5">Change Status</p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(S).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => {
                if (key === 'occupied') {
                  onAddOrder(null);
                } else {
                  onStatusChange(table._id, key);
                }
              }}
              disabled={key === table.status || isOccupied}
              className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize border transition-all ${
                 (key === table.status || isOccupied) ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-80 active:scale-95 shadow-sm'
              }`}
              style={{ borderColor: cfg.border, color: cfg.text, backgroundColor: cfg.bg }}
            >
              <span className="w-2.5 h-2.5 rounded-full inline-block mr-1.5" style={{ backgroundColor: cfg.badge }} />
              {cfg.label}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* Quick actions */}
      <div className="px-4 pb-4 space-y-2 mt-auto pt-4">
        <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-[0.05em] mb-2.5">Quick Actions</p>
        
        {isOccupied && activeOrder && (
          <div className="bg-orange-50 rounded-xl p-3 border border-orange-100 mb-3 shadow-sm">
             <p className="text-[10px] font-black text-orange-600 uppercase tracking-wider flex items-center justify-between">
                <span>Current Order</span>
                <span className="text-[9px] bg-orange-200 px-1.5 py-0.5 rounded text-orange-800">{activeOrder.orderNumber}</span>
             </p>
             <div className="space-y-1.5 mt-2.5 mb-3 max-h-32 overflow-y-auto pr-1">
               {activeOrder.items.map(item => (
                 <div key={item._id} className="flex justify-between text-xs font-semibold text-gray-700">
                    <span className="truncate flex-1 pr-2">{item.quantity} × {item.name}</span>
                 </div>
               ))}
             </div>
             <div className="flex justify-between font-black text-sm text-gray-900 border-t border-orange-200 pt-2.5">
               <span>Total:</span>
               <span>₹{activeOrder.total}</span>
             </div>
          </div>
        )}

        {canManage && (
        <button onClick={() => onAddOrder(activeOrder)}
          className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-white transition-all w-full shadow-md ${
            isOccupied ? 'bg-[#4d626c] hover:bg-[#2d3432]' : 'bg-gradient-to-br from-[#1c6d25] to-[#096119] hover:opacity-90'
          }`}>
          {isOccupied ? <Edit size={14} /> : <Plus size={14} />}
          {isOccupied ? 'Edit Order' : 'Add Order'}
        </button>
        )}
        <Link to="/orders"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs text-[#2d3432] font-semibold hover:bg-white bg-white/50 border border-white transition-colors mt-2 shadow-sm">
          <ShoppingCart size={14} className="text-[#4d626c]" />
          View orders
          <ArrowRight size={12} className="ml-auto text-[#acb3b1]" />
        </Link>
        <Link to="/bookings"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs text-[#2d3432] font-semibold hover:bg-white bg-white/50 border border-white transition-colors shadow-sm">
          <CalendarDays size={14} className="text-[#4d626c]" />
          View bookings
          <ArrowRight size={12} className="ml-auto text-[#acb3b1]" />
        </Link>
      </div>
      </div>
    </div>
  );
}


/* ═══════════════ MAIN COMPONENT ═══════════════ */
export default function FloorMap() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tables,    setTables]    = useState([]);
  const [floors,    setFloors]    = useState([]);
  const [activeFloorKey, setActiveFloorKey] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [view,      setView]      = useState('2d');
  const [selected,  setSelected]  = useState(null);
  const [hovered,   setHovered]   = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter,  setStatusFilter]  = useState('all');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingOrder,  setEditingOrder]  = useState(null);
  const [orderTable,    setOrderTable]    = useState(null);
  const [showMpinModal, setShowMpinModal] = useState(false);
  const [pendingTableSelection, setPendingTableSelection] = useState(null);
  
  const svgRef  = useRef(null);
  const vp = useViewport(svgRef, 700, 500);
  const { socket } = useSocket() || {};
  const { user } = useAuth();
  
  const handleTableSelect = (table) => {
    if (needsMpinGate(user?.role) && user?.hasMpin && !isMpinSessionValid()) {
      setPendingTableSelection(table);
      setShowMpinModal(true);
      return;
    }
    setSelected(table);
  };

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

  // Auto-select table and open order modal when navigating from omnibar with ?table=id
  useEffect(() => {
    const tableId = searchParams.get('table');
    if (tableId && tables.length > 0 && !loading) {
      const table = tables.find(t => t._id === tableId);
      if (table) {
        // Switch to the table's floor if needed
        if (table.floor && table.floor !== activeFloorKey) {
          setActiveFloorKey(table.floor);
        }
        // Close detail panel, open order modal directly
        setSelected(null);
        setOrderTable(table);
        setEditingOrder(null);
        setShowOrderModal(true);
        // Clean up the URL param
        setSearchParams({}, { replace: true });
      }
    }
  }, [tables, loading, searchParams]);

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
  const fixtures = activeFloor?.fixtures || [];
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
        <div className="flex items-center gap-4 px-6 py-4 bg-[#f8faf8] shrink-0 flex-wrap relative z-10 transition-all">
          <h1 className="text-xl font-manrope font-bold text-[#2d3432] tracking-tight">Restaurant Map</h1>

          {/* Floor tabs */}
          {floors.length > 0 && (
            <div className="flex items-center gap-1 p-1 bg-[#f1f4f2] rounded-full shadow-[inset_0_2px_4px_rgba(45,52,50,0.02)]">
              {floors.map(f => (
                <button key={f.key} onClick={() => { setActiveFloorKey(f.key); setSectionFilter('all'); setSelected(null); }}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeFloorKey === f.key ? 'bg-gradient-to-b from-[#1c6d25] to-[#096119] text-white shadow-[0_4px_8px_rgba(28,109,37,0.2)]' : 'text-[#4d626c] hover:text-[#2d3432] hover:bg-white/60'
                  }`}>
                  <Layers size={13} />
                  {f.name}
                </button>
              ))}
            </div>
          )}

          {/* Section filter */}
          <select value={sectionFilter} onChange={e => setSectionFilter(e.target.value)}
            className="text-xs font-semibold bg-[#eaefec] border-transparent rounded-full px-3 py-2 text-[#2d3432] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-transparent outline-none transition-all">
            <option value="all">All sections</option>
            {sections.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
          </select>

          {/* Status filter */}
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="text-xs font-semibold bg-[#eaefec] border-transparent rounded-full px-3 py-2 text-[#2d3432] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-transparent outline-none transition-all">
            <option value="all">All status</option>
            {Object.entries(S).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>

          <div className="flex items-center gap-1.5 text-xs font-bold text-[#59615f] bg-[#f1f4f2] px-3.5 py-2 rounded-full">
            <CalendarDays size={14} className="text-[#acb3b1]" /> {today}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* Zoom controls */}
            <div className="flex items-center gap-1 bg-[#eaefec] rounded-full px-2 py-1.5">
              <button onClick={vp.zoomOut} className="p-0.5 text-[#59615f] hover:text-[#2d3432]"><ZoomOut size={13} /></button>
              <span className="text-[10px] font-semibold text-[#59615f] w-8 text-center">{vp.zoomPercent}%</span>
              <button onClick={vp.zoomIn} className="p-0.5 text-[#59615f] hover:text-[#2d3432]"><ZoomIn size={13} /></button>
            </div>
            <button onClick={vp.resetZoom} title="Reset view"
              className="p-1.5 rounded-full text-[#59615f] hover:text-[#2d3432] hover:bg-[#eaefec] transition-colors">
              <Maximize2 size={15} />
            </button>
            {/* Tab toggle */}
            <div className="flex items-center gap-1 p-1 bg-[#f1f4f2] rounded-full ml-1 shadow-[inset_0_2px_4px_rgba(45,52,50,0.02)]">
              {[['2d', '2D plan'], ['calendar', 'Calendar']].map(([k, l]) => (
                <button key={k} onClick={() => setView(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    view === k ? 'bg-white text-[#2d3432] shadow-sm' : 'text-[#4d626c] hover:text-[#2d3432]'
                  }`}>{l}</button>
              ))}
            </div>
            <button onClick={fetchData} title="Refresh map"
              className="p-1.5 ml-1 rounded-full text-[#59615f] hover:text-[#2d3432] hover:bg-[#eaefec] transition-colors">
              <RefreshCw size={15} />
            </button>
            <Link to="/floor-map/edit"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1c6d25] bg-[#9df197]/30 px-4 py-2 rounded-full hover:bg-[#9df197]/50 transition-colors ml-2">
              <PenLine size={13} /> Edit Layout
            </Link>
          </div>
        </div>

        {/* Canvas */}
        {view === '2d' ? (
          <div className="flex-1 overflow-hidden p-6 bg-[#f1f4f2] relative z-0">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <div className="w-8 h-8 border-3 border-[#1c6d25] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <svg ref={svgRef} width="100%" height="100%" viewBox={vp.viewBox} className="rounded-3xl bg-white/70 backdrop-blur-3xl shadow-[0_4px_24px_rgba(45,52,50,0.04)]"
                style={{ cursor: vp.isPanning ? 'grabbing' : vp.isPanMode ? 'grab' : 'default' }}
                onMouseDown={vp.handlers.onMouseDown}
                onClick={(e) => { if (vp.didPanRef.current) return; if (e.target === e.currentTarget || e.target.tagName === 'rect' && e.target.dataset.zone) setSelected(null); }}>
                <defs>
                  <pattern id="dotGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.5" fill="#acb3b1" opacity="0.15" />
                  </pattern>
                  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="1" stdDeviation="3" floodOpacity="0.1" />
                  </filter>
                </defs>

                {/* Base grid */}
                <rect width="1000" height="800" fill="url(#dotGrid)" rx="24" />

                {/* Section zones */}
                {zones.map(z => (
                  <g key={z.key}>
                    <rect data-zone="true" x={z.x} y={z.y} width={z.w} height={z.h} rx={16}
                      fill={sectionFilter !== 'all' && sectionFilter !== z.key ? '#ffffff' : z.color}
                      opacity={sectionFilter !== 'all' && sectionFilter !== z.key ? 0.3 : 1} />
                    <text x={z.x + 12} y={z.y + 20} fill="#59615f" fontSize={9} fontWeight="800" letterSpacing="0.15em">
                      {z.label.toUpperCase()}
                    </text>
                  </g>
                ))}

                {/* Fixtures (read-only) */}
                {fixtures.map(fx => (
                  <g key={fx.id} transform={`translate(${fx.x}, ${fx.y})`}>
                    <g transform={`rotate(${fx.rotation || 0}, ${fx.w / 2}, ${fx.h / 2})`}>
                      <FixtureShape type={fx.type} w={fx.w} h={fx.h} />
                    </g>
                    {fx.label && (
                      <text x={fx.w / 2} y={fx.h + 10} textAnchor="middle" fill="#6b7280" fontSize={7} fontWeight="600">
                        {fx.label}
                      </text>
                    )}
                  </g>
                ))}

                {/* Tables */}
                {filtered.map(table => (
                  <TableSVG key={table._id} table={table}
                    isSelected={selected?._id === table._id}
                    onSelect={handleTableSelect}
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
            <div className="flex items-center gap-6 mt-5 flex-wrap px-2">
              {Object.entries(S).map(([key, cfg]) => (
                <div key={key} className="flex items-center gap-2 text-xs font-semibold text-[#4d626c]">
                  <span className="w-3 h-3 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: cfg.badge }} />
                  {cfg.label}
                  <span className="font-bold text-[#2d3432] ml-0.5">{counts[key] || 0}</span>
                </div>
              ))}
              <div className="w-px h-4 bg-[#dde4e1] mx-1" />
              <div className="text-xs font-medium text-[#59615f]">
                Total: <strong className="text-[#2d3432] font-black tracking-tight">{floorTables.length}</strong> tables
                <span className="mx-1.5 text-[#acb3b1]">•</span> <strong className="text-[#2d3432] font-black tracking-tight">{floorTables.reduce((s, t) => s + t.capacity, 0)}</strong> seats
              </div>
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
            role={user?.role}
            onOpenOrderModal={(order) => {
              if (needsMpinGate(user?.role) && user?.hasMpin && !isMpinSessionValid()) {
                setPendingTableSelection({ table: selected, isDirectOrder: true });
                setSelected(null);
                setShowMpinModal(true);
                return;
              }
              setOrderTable(selected); setSelected(null); setEditingOrder(order || null); setShowOrderModal(true);
            }}
          />
        )}

        {showOrderModal && orderTable && (
          <NewOrderModal
            existingOrder={editingOrder}
            initialTableId={orderTable._id}
            initialTableNumber={orderTable.number ?? orderTable.tableNumber}
            onSave={async (f) => {
              if (editingOrder) {
                 await api.put(`/orders/${editingOrder._id}`, f);
                 toast.success('Order updated');
              } else {
                 await api.post('/orders', f);
                 toast.success('Order placed');
              }
              fetchData();
            }}
            onClose={() => { setShowOrderModal(false); setEditingOrder(null); setOrderTable(null); }}     
          />
        )}

        {showMpinModal && (
          <MpinModal
            onSuccess={() => {
              setShowMpinModal(false);
              if (pendingTableSelection) {
                if (pendingTableSelection.isDirectOrder) {
                  setOrderTable(pendingTableSelection.table);
                  setEditingOrder(null);
                  setShowOrderModal(true);
                } else {
                  setSelected(pendingTableSelection);
                }
                setPendingTableSelection(null);
              }
            }}
            onCancel={() => {
              setShowMpinModal(false);
              setPendingTableSelection(null);
            }}
          />
        )}
      </div>
    );
  }
