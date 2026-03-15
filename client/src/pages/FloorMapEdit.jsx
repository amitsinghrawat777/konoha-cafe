import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Undo2, Redo2, ZoomIn, ZoomOut, X, ChevronDown, ChevronRight,
  RotateCcw, Save, Plus, Trash2, Users, Hash, Maximize2, Type,
  Layers, Pencil,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

/* ═══ Constants ═══ */
const GRID     = 14;
const CANVAS_W = 700;
const CANVAS_H = 500;
const HANDLE_R = 5;
const MIN_ZONE = 56;

const snap = (v) => Math.round(v / GRID) * GRID;

/* ── Status palette ── */
const ST = {
  free:     { bg: '#f0fdf4', border: '#86efac', badge: '#22c55e', text: '#16a34a', chair: '#bbf7d0' },
  occupied: { bg: '#fff7ed', border: '#fdba74', badge: '#f97316', text: '#ea580c', chair: '#fed7aa' },
  booked:   { bg: '#eff6ff', border: '#93c5fd', badge: '#3b82f6', text: '#2563eb', chair: '#bfdbfe' },
  reserved: { bg: '#faf5ff', border: '#c4b5fd', badge: '#a855f7', text: '#7c3aed', chair: '#ddd6fe' },
};

/* ── Zone color presets ── */
const ZONE_COLORS = [
  { label: 'Yellow',  value: '#fefce8' },
  { label: 'Green',   value: '#f0fdf4' },
  { label: 'Purple',  value: '#faf5ff' },
  { label: 'Orange',  value: '#fff7ed' },
  { label: 'Blue',    value: '#eff6ff' },
  { label: 'Rose',    value: '#fff1f2' },
  { label: 'Cyan',    value: '#ecfeff' },
  { label: 'Gray',    value: '#f9fafb' },
];

/* ── Default zones for new floors ── */
const DEFAULT_ZONES = [
  { key: 'section-1', label: 'Main Area', x: 16, y: 16, w: 400, h: 300, color: '#f0fdf4' },
];

/* ── Palette items ── */
const PALETTE = [
  { key: 'tables', label: 'Tables', items: [
    { label: 'Round 2p',  shape: 'round',     capacity: 2, emoji: '⭕' },
    { label: 'Round 4p',  shape: 'round',     capacity: 4, emoji: '⭕' },
    { label: 'Square 4p', shape: 'square',    capacity: 4, emoji: '⬜' },
    { label: 'Rect 6p',   shape: 'rectangle', capacity: 6, emoji: '▬'  },
    { label: 'Rect 8p',   shape: 'rectangle', capacity: 8, emoji: '▬'  },
  ]},
  { key: 'decor', label: 'Decor', items: [
    { label: 'Plant', emoji: '🌿' },
    { label: 'Lamp',  emoji: '💡' },
    { label: 'Art',   emoji: '🖼️' },
  ]},
  { key: 'markers', label: 'Markers', items: [
    { label: 'Entrance', emoji: '🚪' },
    { label: 'Exit',     emoji: '🚨' },
    { label: 'WC',       emoji: '🚻' },
    { label: 'Bar',      emoji: '🍺' },
  ]},
];

/* ── Table dimensions ── */
function dims(shape) {
  if (shape === 'round')     return { w: 44, h: 44 };
  if (shape === 'rectangle') return { w: 80, h: 44 };
  return { w: 48, h: 48 };
}

/* ── Chair positions ── */
function chairPos(shape, capacity, w, h) {
  const r = 5, gap = 3, ch = [];
  if (shape === 'round') {
    const cx = w / 2, cy = h / 2, tr = w / 2;
    for (let i = 0; i < capacity; i++) {
      const a = (2 * Math.PI * i) / capacity - Math.PI / 2;
      ch.push({ x: cx + (tr + r + gap) * Math.cos(a), y: cy + (tr + r + gap) * Math.sin(a) });
    }
  } else if (shape === 'rectangle') {
    const ps = Math.ceil(capacity / 2);
    for (let i = 0; i < ps && ch.length < capacity; i++) ch.push({ x: w * (i + 1) / (ps + 1), y: -(r + gap) });
    for (let i = 0; i < ps && ch.length < capacity; i++) ch.push({ x: w * (i + 1) / (ps + 1), y: h + r + gap });
  } else {
    const sides = [{ x: w/2, y: -(r+gap) }, { x: w+r+gap, y: h/2 }, { x: w/2, y: h+r+gap }, { x: -(r+gap), y: h/2 }];
    for (let i = 0; i < capacity; i++) ch.push(sides[i % 4]);
  }
  return ch;
}

/* ── Resize handle positions ── */
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
function handleXY(h, z) {
  const mx = z.x + z.w / 2, my = z.y + z.h / 2;
  const map = {
    nw: { x: z.x, y: z.y }, n: { x: mx, y: z.y }, ne: { x: z.x + z.w, y: z.y },
    e: { x: z.x + z.w, y: my }, se: { x: z.x + z.w, y: z.y + z.h },
    s: { x: mx, y: z.y + z.h }, sw: { x: z.x, y: z.y + z.h }, w: { x: z.x, y: my },
  };
  return map[h];
}
function handleCursor(h) {
  const map = { nw: 'nwse-resize', n: 'ns-resize', ne: 'nesw-resize', e: 'ew-resize',
    se: 'nwse-resize', s: 'ns-resize', sw: 'nesw-resize', w: 'ew-resize' };
  return map[h];
}

/* ═══ SVG Table block ═══ */
function EditTable({ table, isSel, onMouseDown }) {
  const s  = ST[table.status] || ST.free;
  const { w, h } = dims(table.shape);
  const rx = table.shape === 'round' ? w / 2 : 6;
  const ch = chairPos(table.shape, table.capacity, w, h);

  return (
    <g transform={`translate(${table.position.x}, ${table.position.y})`}
      onMouseDown={(e) => onMouseDown(e, table)} style={{ cursor: 'grab' }}>
      {ch.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r={5} fill={s.chair} stroke={s.border} strokeWidth={0.8} />
      ))}
      <rect x={0} y={0} width={w} height={h} rx={rx}
        fill={s.bg} stroke={isSel ? '#16a34a' : s.border} strokeWidth={isSel ? 2.5 : 1.5} />
      {isSel && <rect x={-3} y={-3} width={w+6} height={h+6} rx={rx+3}
        fill="none" stroke="#16a34a" strokeWidth={1.5} strokeDasharray="4,2" />}
      <circle cx={12} cy={12} r={9} fill={s.badge} />
      <text x={12} y={15.5} textAnchor="middle" fill="#fff" fontSize={8} fontWeight="700">{table.number}</text>
      <text x={w/2} y={h/2+3} textAnchor="middle" fill={s.text} fontSize={9} fontWeight="600">{table.capacity}p</text>
    </g>
  );
}

/* ═══ Table properties panel ═══ */
function TableProps({ table, zones, onChange, onDelete, onClose }) {
  const update = (key, val) => onChange(table._id, { ...table, [key]: val });
  return (
    <div className="w-56 shrink-0 bg-white border-l border-[#e5e7e0] flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7e0]">
        <h3 className="text-sm font-semibold text-gray-900">Table #{table.number}</h3>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-md text-gray-400"><X size={14} /></button>
      </div>
      <div className="p-4 space-y-3 flex-1">
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Number</label>
          <div className="flex items-center gap-2">
            <Hash size={13} className="text-gray-400" />
            <input type="number" min={1} className="input text-sm flex-1"
              value={table.number} onChange={e => update('number', Number(e.target.value))} />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Capacity</label>
          <div className="flex items-center gap-2">
            <Users size={13} className="text-gray-400" />
            <input type="number" min={1} max={12} className="input text-sm flex-1"
              value={table.capacity} onChange={e => update('capacity', Number(e.target.value))} />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Shape</label>
          <div className="flex gap-1">
            {['round', 'square', 'rectangle'].map(s => (
              <button key={s} onClick={() => update('shape', s)}
                className={`flex-1 text-xs py-1.5 rounded-lg border capitalize transition-all ${
                  table.shape === s ? 'bg-green-50 border-green-300 text-green-700 font-semibold' : 'border-[#e5e7e0] text-gray-500 hover:border-gray-300'
                }`}>{s}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Section</label>
          <select className="input text-sm" value={table.section}
            onChange={e => update('section', e.target.value)}>
            {zones.map(z => <option key={z.key} value={z.key}>{z.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Status</label>
          <select className="input text-sm" value={table.status}
            onChange={e => update('status', e.target.value)}>
            {Object.keys(ST).map(k => <option key={k} value={k} className="capitalize">{k}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Position</label>
          <div className="flex gap-2">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">X</span>
              <input type="number" className="input text-xs flex-1" value={table.position.x}
                onChange={e => update('position', { ...table.position, x: Number(e.target.value) })} />
            </div>
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">Y</span>
              <input type="number" className="input text-xs flex-1" value={table.position.y}
                onChange={e => update('position', { ...table.position, y: Number(e.target.value) })} />
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 border-t border-[#e5e7e0]">
        <button onClick={() => onDelete(table._id)}
          className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 border border-red-200 rounded-lg py-2 hover:bg-red-50 transition-colors">
          <Trash2 size={12} /> Delete table
        </button>
      </div>
    </div>
  );
}

/* ═══ Zone properties panel ═══ */
function ZoneProps({ zone, onUpdate, onDelete, onClose }) {
  return (
    <div className="w-56 shrink-0 bg-white border-l border-[#e5e7e0] flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7e0]">
        <h3 className="text-sm font-semibold text-gray-900">Section Zone</h3>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-md text-gray-400"><X size={14} /></button>
      </div>
      <div className="p-4 space-y-3 flex-1">
        {/* Name */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Name</label>
          <div className="flex items-center gap-2">
            <Type size={13} className="text-gray-400" />
            <input className="input text-sm flex-1" value={zone.label}
              onChange={e => onUpdate({ ...zone, label: e.target.value })} />
          </div>
        </div>

        {/* Key / ID */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Key (ID)</label>
          <input className="input text-sm text-gray-500" value={zone.key}
            onChange={e => onUpdate({ ...zone, key: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
          <p className="text-[9px] text-gray-400 mt-0.5">Used when assigning tables</p>
        </div>

        {/* Color picker */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Color</label>
          <div className="grid grid-cols-4 gap-1.5">
            {ZONE_COLORS.map(c => (
              <button key={c.value} onClick={() => onUpdate({ ...zone, color: c.value })}
                title={c.label}
                className={`w-full aspect-square rounded-lg border-2 transition-all ${
                  zone.color === c.value ? 'border-green-500 scale-110 shadow-sm' : 'border-transparent hover:border-gray-300'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>

        {/* Position */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Position</label>
          <div className="flex gap-2">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">X</span>
              <input type="number" className="input text-xs flex-1" value={Math.round(zone.x)}
                onChange={e => onUpdate({ ...zone, x: Number(e.target.value) })} />
            </div>
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">Y</span>
              <input type="number" className="input text-xs flex-1" value={Math.round(zone.y)}
                onChange={e => onUpdate({ ...zone, y: Number(e.target.value) })} />
            </div>
          </div>
        </div>

        {/* Size */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Size</label>
          <div className="flex gap-2">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">W</span>
              <input type="number" min={MIN_ZONE} className="input text-xs flex-1" value={Math.round(zone.w)}
                onChange={e => onUpdate({ ...zone, w: Math.max(MIN_ZONE, Number(e.target.value)) })} />
            </div>
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">H</span>
              <input type="number" min={MIN_ZONE} className="input text-xs flex-1" value={Math.round(zone.h)}
                onChange={e => onUpdate({ ...zone, h: Math.max(MIN_ZONE, Number(e.target.value)) })} />
            </div>
          </div>
        </div>

        {/* Preview */}
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Preview</label>
          <div className="rounded-lg border border-[#e5e7e0] p-3 flex items-center gap-2"
            style={{ backgroundColor: zone.color }}>
            <span className="w-3 h-3 rounded-sm border border-gray-300" style={{ backgroundColor: zone.color }} />
            <span className="text-xs font-medium text-gray-600">{zone.label}</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-[#e5e7e0]">
        <button onClick={() => onDelete(zone.key)}
          className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 border border-red-200 rounded-lg py-2 hover:bg-red-50 transition-colors">
          <Trash2 size={12} /> Delete section
        </button>
      </div>
    </div>
  );
}

/* ═══════════════ MAIN COMPONENT ═══════════════ */
export default function FloorMapEdit() {
  const [allTables, setAllTables] = useState([]);
  const [floors,    setFloors]    = useState([]);
  const [activeFloorKey, setActiveFloorKey] = useState(null);
  const [zones,     setZones]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [sel,       setSel]       = useState(null); // { type: 'table'|'zone', id: string }
  const [zoom,      setZoom]      = useState(100);
  const [saving,    setSaving]    = useState(false);
  const [dirty,     setDirty]     = useState(false);
  const [history,   setHistory]   = useState([]);
  const [hIdx,      setHIdx]      = useState(-1);
  const [drag,      setDrag]      = useState(null);
  const [openSections, setOpenSections] = useState({ tables: true, sections: true });
  const [floorModal, setFloorModal] = useState(null); // null | { mode: 'create'|'rename', floorId?, name: '' }
  const svgRef = useRef(null);

  /* ── Tables for active floor ── */
  const tables = allTables.filter(t => t.floor === activeFloorKey);

  /* ── Load ── */
  useEffect(() => {
    Promise.all([api.get('/floors'), api.get('/tables')])
      .then(([floorsRes, tablesRes]) => {
        const floorData = floorsRes.data.data;
        setFloors(floorData);
        setAllTables(tablesRes.data.data);
        if (floorData.length > 0) {
          const firstKey = floorData[0].key;
          setActiveFloorKey(firstKey);
          const firstZones = floorData[0].zones || [];
          setZones(firstZones);
          const floorTables = tablesRes.data.data.filter(t => t.floor === firstKey);
          pushHistDirect({ tables: floorTables, zones: firstZones });
        }
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  /* ── Switch floor ── */
  const switchFloor = (key) => {
    if (key === activeFloorKey) return;
    setActiveFloorKey(key);
    const floor = floors.find(f => f.key === key);
    const floorZones = floor?.zones || [];
    setZones(floorZones);
    setSel(null);
    setDirty(false);
    const floorTables = allTables.filter(t => t.floor === key);
    setHistory([{ tables: JSON.parse(JSON.stringify(floorTables)), zones: JSON.parse(JSON.stringify(floorZones)) }]);
    setHIdx(0);
  };

  /* ── History ── */
  const pushHistDirect = (snapshot) => {
    setHistory([JSON.parse(JSON.stringify(snapshot))]);
    setHIdx(0);
  };

  const pushHist = useCallback((snapshot) => {
    setHistory(prev => {
      const next = [...prev.slice(0, hIdx + 1), JSON.parse(JSON.stringify(snapshot))];
      setHIdx(next.length - 1);
      return next.slice(-30);
    });
  }, [hIdx]);

  const undo = () => {
    if (hIdx <= 0) return;
    const prev = history[hIdx - 1];
    setAllTables(at => [...at.filter(t => t.floor !== activeFloorKey), ...JSON.parse(JSON.stringify(prev.tables))]);
    setZones(JSON.parse(JSON.stringify(prev.zones)));
    setHIdx(hIdx - 1); setDirty(true);
  };
  const redo = () => {
    if (hIdx >= history.length - 1) return;
    const next = history[hIdx + 1];
    setAllTables(at => [...at.filter(t => t.floor !== activeFloorKey), ...JSON.parse(JSON.stringify(next.tables))]);
    setZones(JSON.parse(JSON.stringify(next.zones)));
    setHIdx(hIdx + 1); setDirty(true);
  };

  /* ── SVG coords ── */
  const toSVG = useCallback((cx, cy) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = cx; pt.y = cy;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }, []);

  /* ── Detect section for a point ── */
  const detectSection = useCallback((px, py) => {
    for (const z of zones) {
      if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) return z.key;
    }
    return zones[0]?.key || 'main';
  }, [zones]);

  /* ══════ Drag logic (unified: table / zone-move / zone-resize) ══════ */
  const startTableDrag = (e, table) => {
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'table', id: table._id, ox: x - table.position.x, oy: y - table.position.y });
    setSel({ type: 'table', id: table._id });
  };

  const startZoneMove = (e, zone) => {
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'zone-move', key: zone.key, ox: x - zone.x, oy: y - zone.y });
    setSel({ type: 'zone', id: zone.key });
  };

  const startZoneResize = (e, zone, handle) => {
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'zone-resize', key: zone.key, handle, sx: x, sy: y, orig: { ...zone } });
    setSel({ type: 'zone', id: zone.key });
  };

  const onMove = useCallback((e) => {
    if (!drag) return;
    const { x, y } = toSVG(e.clientX, e.clientY);

    if (drag.type === 'table') {
      const nx = snap(x - drag.ox), ny = snap(y - drag.oy);
      setAllTables(prev => prev.map(t =>
        t._id === drag.id
          ? { ...t, position: { x: Math.max(0, Math.min(CANVAS_W - 50, nx)), y: Math.max(0, Math.min(CANVAS_H - 50, ny)) }, section: detectSection(nx, ny) }
          : t
      ));
    }

    if (drag.type === 'zone-move') {
      const nx = snap(x - drag.ox), ny = snap(y - drag.oy);
      setZones(prev => prev.map(z =>
        z.key === drag.key
          ? { ...z, x: Math.max(0, Math.min(CANVAS_W - z.w, nx)), y: Math.max(0, Math.min(CANVAS_H - z.h, ny)) }
          : z
      ));
    }

    if (drag.type === 'zone-resize') {
      const dx = snap(x - drag.sx), dy = snap(y - drag.sy);
      const o = drag.orig;
      let nx = o.x, ny = o.y, nw = o.w, nh = o.h;

      if (drag.handle.includes('w')) { nx = o.x + dx; nw = o.w - dx; }
      if (drag.handle.includes('e') || drag.handle === 'e') { nw = o.w + dx; }
      if (drag.handle.includes('n') && drag.handle !== 'ne' && drag.handle !== 'nw') { ny = o.y + dy; nh = o.h - dy; }
      if (drag.handle === 'nw' || drag.handle === 'n' || drag.handle === 'ne') { ny = o.y + dy; nh = o.h - dy; }
      if (drag.handle.includes('s') && drag.handle !== 'se' && drag.handle !== 'sw') { nh = o.h + dy; }
      if (drag.handle === 'sw' || drag.handle === 's' || drag.handle === 'se') { nh = o.h + dy; }
      if (drag.handle === 'ne') { nw = o.w + dx; }
      if (drag.handle === 'se') { nw = o.w + dx; }
      if (drag.handle === 'sw') { nx = o.x + dx; nw = o.w - dx; }

      if (nw < MIN_ZONE) { if (drag.handle.includes('w')) nx = o.x + o.w - MIN_ZONE; nw = Math.max(MIN_ZONE, nw); }
      if (nh < MIN_ZONE) { if (drag.handle.includes('n')) ny = o.y + o.h - MIN_ZONE; nh = Math.max(MIN_ZONE, nh); }
      nx = Math.max(0, nx); ny = Math.max(0, ny);
      nw = Math.min(nw, CANVAS_W - nx); nh = Math.min(nh, CANVAS_H - ny);

      setZones(prev => prev.map(z => z.key === drag.key ? { ...z, x: nx, y: ny, w: nw, h: nh } : z));
    }

    setDirty(true);
  }, [drag, toSVG, detectSection]);

  const endDrag = useCallback(() => {
    if (drag) pushHist({ tables, zones });
    setDrag(null);
  }, [drag, tables, zones, pushHist]);

  useEffect(() => {
    if (!drag) return;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', endDrag);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', endDrag); };
  }, [drag, onMove, endDrag]);

  /* ── Table CRUD ── */
  const addTable = async (template) => {
    const maxNum = allTables.reduce((m, t) => Math.max(m, t.number), 0);
    try {
      const res = await api.post('/tables', {
        number: maxNum + 1, capacity: template.capacity || 4, shape: template.shape || 'square',
        section: zones[0]?.key || 'main',
        floor: activeFloorKey,
        position: { x: snap(200 + Math.random() * 200), y: snap(200 + Math.random() * 100) },
        status: 'free',
      });
      const c = res.data.data;
      setAllTables(prev => [...prev, c]);
      pushHist({ tables: [...tables, c], zones });
      setSel({ type: 'table', id: c._id });
      toast.success(`Table ${c.number} added`);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const deleteTable = async (id) => {
    if (!confirm('Delete this table?')) return;
    try {
      await api.delete(`/tables/${id}`);
      setAllTables(prev => prev.filter(t => t._id !== id));
      const next = tables.filter(t => t._id !== id);
      pushHist({ tables: next, zones });
      if (sel?.id === id) setSel(null);
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  const updateTableLocal = (id, updated) => {
    setAllTables(prev => prev.map(t => t._id === id ? updated : t));
    setDirty(true);
  };

  /* ── Zone CRUD ── */
  const addZone = () => {
    const idx = zones.length + 1;
    const nz = {
      key: `section-${idx}`,
      label: `New Section ${idx}`,
      x: snap(50 + Math.random() * 100),
      y: snap(50 + Math.random() * 100),
      w: 200, h: 140,
      color: ZONE_COLORS[idx % ZONE_COLORS.length].value,
    };
    setZones(prev => [...prev, nz]);
    setSel({ type: 'zone', id: nz.key });
    setDirty(true);
    pushHist({ tables, zones: [...zones, nz] });
  };

  const updateZone = (updated) => {
    const oldKey = sel?.id;
    setZones(prev => prev.map(z => z.key === oldKey ? updated : z));
    if (oldKey !== updated.key) {
      setAllTables(prev => prev.map(t => t.section === oldKey && t.floor === activeFloorKey ? { ...t, section: updated.key } : t));
      setSel({ type: 'zone', id: updated.key });
    }
    setDirty(true);
  };

  const deleteZone = (key) => {
    if (zones.length <= 1) { toast.error('Keep at least one section'); return; }
    if (!confirm('Delete this section?')) return;
    const fallback = zones.find(z => z.key !== key)?.key || 'main';
    setAllTables(prev => prev.map(t => t.section === key && t.floor === activeFloorKey ? { ...t, section: fallback } : t));
    const next = zones.filter(z => z.key !== key);
    setZones(next);
    setSel(null); setDirty(true);
    pushHist({ tables, zones: next });
    toast.success('Section deleted');
  };

  /* ── Floor CRUD ── */
  const createFloor = async (name) => {
    const key = 'floor-' + Date.now();
    try {
      const res = await api.post('/floors', {
        name,
        key,
        order: floors.length,
        zones: DEFAULT_ZONES,
      });
      const newFloor = res.data.data;
      setFloors(prev => [...prev, newFloor]);
      switchFloor(newFloor.key);
      toast.success(`Floor "${name}" created`);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create floor'); }
  };

  const renameFloor = async (floorId, newName) => {
    try {
      const res = await api.put(`/floors/${floorId}`, { name: newName });
      setFloors(prev => prev.map(f => f._id === floorId ? res.data.data : f));
      toast.success('Floor renamed');
    } catch { toast.error('Failed to rename'); }
  };

  const deleteFloor = async (floorId) => {
    if (floors.length <= 1) { toast.error('Cannot delete the last floor'); return; }
    if (!confirm('Delete this floor? Tables will be moved to another floor.')) return;
    try {
      await api.delete(`/floors/${floorId}`);
      const remaining = floors.filter(f => f._id !== floorId);
      setFloors(remaining);
      // Refresh tables since backend moved them
      const tablesRes = await api.get('/tables');
      setAllTables(tablesRes.data.data);
      if (activeFloorKey === floors.find(f => f._id === floorId)?.key) {
        switchFloor(remaining[0].key);
      }
      toast.success('Floor deleted');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  /* ── Save ── */
  const saveAll = async () => {
    setSaving(true);
    try {
      // Save tables for this floor
      await Promise.all(tables.map(t =>
        api.put(`/tables/${t._id}`, { number: t.number, capacity: t.capacity, shape: t.shape, section: t.section, position: t.position, status: t.status, floor: t.floor })
      ));
      // Save zones to the floor document
      const activeFloor = floors.find(f => f.key === activeFloorKey);
      if (activeFloor) {
        const res = await api.put(`/floors/${activeFloor._id}`, { zones });
        setFloors(prev => prev.map(f => f._id === activeFloor._id ? res.data.data : f));
      }
      setDirty(false);
      toast.success('Layout saved!');
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const reset = () => {
    if (history.length > 0) {
      const o = history[0];
      setAllTables(at => [...at.filter(t => t.floor !== activeFloorKey), ...JSON.parse(JSON.stringify(o.tables))]);
      setZones(JSON.parse(JSON.stringify(o.zones)));
      setHIdx(0); setDirty(false); setSel(null);
    }
  };

  /* ── Derived ── */
  const selTable = sel?.type === 'table' ? tables.find(t => t._id === sel.id) : null;
  const selZone  = sel?.type === 'zone'  ? zones.find(z => z.key === sel.id) : null;
  const cursorStyle = drag
    ? (drag.type === 'zone-resize' ? handleCursor(drag.handle) : 'grabbing')
    : 'default';

  return (
    <div className="flex animate-fade-in -m-5 overflow-hidden" style={{ height: 'calc(100vh - 64px)' }}>
      {/* ══ Left palette ══ */}
      <div className="w-48 shrink-0 bg-white border-r border-[#e5e7e0] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[#e5e7e0] shrink-0">
          <h2 className="text-sm font-semibold text-gray-900">Elements</h2>
          <p className="text-[10px] text-gray-400 mt-0.5">Click to add to canvas</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Floors management */}
          <div className="border-b border-[#f3f4f6]">
            <div className="flex items-center gap-2 px-3 py-2">
              <Layers size={11} className="text-gray-400" />
              <span className="text-xs font-semibold text-gray-700 flex-1">Floors</span>
              <span className="text-[10px] text-gray-300">{floors.length}</span>
            </div>
            <div className="px-2 pb-2 space-y-0.5">
              {floors.map(f => (
                <div key={f._id} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-all ${
                  activeFloorKey === f.key
                    ? 'bg-green-50 border border-green-300 text-green-700 font-medium'
                    : 'hover:bg-gray-50 text-gray-600 border border-transparent cursor-pointer'
                }`}>
                  <button className="flex-1 text-left truncate" onClick={() => switchFloor(f.key)}>
                    {f.name}
                  </button>
                  <button
                    onClick={() => setFloorModal({ mode: 'rename', floorId: f._id, name: f.name })}
                    className="p-0.5 hover:bg-gray-200 rounded text-gray-400 hover:text-gray-600"
                    title="Rename floor"
                  >
                    <Pencil size={10} />
                  </button>
                  {floors.length > 1 && (
                    <button
                      onClick={() => deleteFloor(f._id)}
                      className="p-0.5 hover:bg-red-100 rounded text-gray-400 hover:text-red-500"
                      title="Delete floor"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
              ))}
              <button onClick={() => setFloorModal({ mode: 'create', name: '' })}
                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-green-600 hover:bg-green-50 transition-colors font-medium">
                <Plus size={12} /> Add floor
              </button>
            </div>
          </div>

          {/* Sections palette */}
          <div className="border-b border-[#f3f4f6]">
            <button onClick={() => setOpenSections(p => ({ ...p, sections: !p.sections }))}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors text-left">
              {openSections.sections ? <ChevronDown size={11} className="text-gray-400" /> : <ChevronRight size={11} className="text-gray-400" />}
              <span className="text-xs font-semibold text-gray-700">Sections</span>
              <span className="ml-auto text-[10px] text-gray-300">{zones.length}</span>
            </button>
            {openSections.sections && (
              <div className="px-2 pb-2 space-y-1">
                {zones.map(z => (
                  <button key={z.key}
                    onClick={() => setSel({ type: 'zone', id: z.key })}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-all text-xs ${
                      sel?.type === 'zone' && sel.id === z.key
                        ? 'bg-green-50 border border-green-300 text-green-700 font-medium'
                        : 'hover:bg-gray-50 text-gray-600 border border-transparent'
                    }`}>
                    <span className="w-3 h-3 rounded-sm shrink-0 border border-gray-200" style={{ backgroundColor: z.color }} />
                    <span className="truncate">{z.label}</span>
                  </button>
                ))}
                <button onClick={addZone}
                  className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-green-600 hover:bg-green-50 transition-colors font-medium">
                  <Plus size={12} /> Add section
                </button>
              </div>
            )}
          </div>

          {/* Table + decor + markers palette */}
          {PALETTE.map(section => {
            const isOpen = openSections[section.key] ?? false;
            return (
              <div key={section.key} className="border-b border-[#f3f4f6]">
                <button onClick={() => setOpenSections(p => ({ ...p, [section.key]: !p[section.key] }))}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors text-left">
                  {isOpen ? <ChevronDown size={11} className="text-gray-400" /> : <ChevronRight size={11} className="text-gray-400" />}
                  <span className="text-xs font-semibold text-gray-700">{section.label}</span>
                  <span className="ml-auto text-[10px] text-gray-300">{section.items.length}</span>
                </button>
                {isOpen && (
                  <div className="grid grid-cols-2 gap-1 px-2 pb-2">
                    {section.items.map(item => (
                      <button key={item.label}
                        onClick={() => item.shape && addTable(item)}
                        className="flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg border border-[#e5e7e0] bg-white
                                   hover:border-green-300 hover:bg-green-50 cursor-pointer transition-all select-none active:scale-95"
                        title={item.shape ? `Add ${item.label}` : item.label}>
                        <span className="text-base leading-none">{item.emoji}</span>
                        <span className="text-[9px] text-gray-500 text-center leading-tight">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-3 py-2.5 border-t border-[#e5e7e0] bg-gray-50 shrink-0">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{tables.length} tables</span>
            <span>{zones.length} zones</span>
          </div>
        </div>
      </div>

      {/* ══ Canvas ══ */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#f5f5f0]">
        {/* Toolbar */}
        <div className="bg-white border-b border-[#e5e7e0] px-3 py-2 flex items-center gap-1.5 shrink-0">
          {/* Floor tabs in toolbar */}
          {floors.length > 1 && (
            <>
              <div className="flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
                {floors.map(f => (
                  <button key={f.key} onClick={() => switchFloor(f.key)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                      activeFloorKey === f.key ? 'bg-green-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}>
                    <Layers size={10} />
                    {f.name}
                  </button>
                ))}
              </div>
              <div className="w-px h-5 bg-gray-200 mx-0.5" />
            </>
          )}

          <button onClick={undo} disabled={hIdx <= 0} title="Undo"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
            <Undo2 size={14} />
          </button>
          <button onClick={redo} disabled={hIdx >= history.length - 1} title="Redo"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
            <Redo2 size={14} />
          </button>
          <div className="w-px h-5 bg-gray-200 mx-0.5" />
          <button onClick={reset} title="Reset"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
            <RotateCcw size={13} />
          </button>
          {dirty && (
            <span className="text-[10px] text-orange-500 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full ml-1 animate-pulse">
              Unsaved
            </span>
          )}
          <div className="flex-1" />
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg px-2 py-1">
            <button onClick={() => setZoom(v => Math.max(50, v - 10))} className="p-0.5 text-gray-500 hover:text-gray-900"><ZoomOut size={12} /></button>
            <span className="text-[10px] font-mono text-gray-600 w-8 text-center">{zoom}%</span>
            <button onClick={() => setZoom(v => Math.min(200, v + 10))} className="p-0.5 text-gray-500 hover:text-gray-900"><ZoomIn size={12} /></button>
          </div>
          <button onClick={() => setZoom(100)} title="Reset zoom"
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Maximize2 size={12} />
          </button>
          <button onClick={saveAll} disabled={saving || !dirty}
            className="flex items-center gap-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg transition-colors shadow-sm">
            <Save size={12} /> {saving ? 'Saving…' : 'Save'}
          </button>
          <Link to="/floor-map" title="Exit"
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors ml-0.5">
            <X size={14} />
          </Link>
        </div>

        {/* SVG */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top left', transition: 'transform 0.15s ease' }}>
              <svg ref={svgRef} width={CANVAS_W} height={CANVAS_H}
                className="rounded-2xl border border-[#e5e7e0] bg-white select-none"
                style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.06)', cursor: cursorStyle }}
                onClick={(e) => {
                  if (e.target === svgRef.current?.querySelector('[data-bg]') || e.target.dataset.bg) {
                    if (!drag) setSel(null);
                  }
                }}>
                <defs>
                  <pattern id="egrid" width={GRID * 2} height={GRID * 2} patternUnits="userSpaceOnUse">
                    <path d={`M ${GRID*2} 0 L 0 0 0 ${GRID*2}`} fill="none" stroke="#f3f4f6" strokeWidth="0.6" />
                  </pattern>
                </defs>

                <rect data-bg="true" width={CANVAS_W} height={CANVAS_H} fill="url(#egrid)" rx="16" />

                {/* ── Zone backgrounds ── */}
                {zones.map(z => {
                  const isSel = sel?.type === 'zone' && sel.id === z.key;
                  return (
                    <g key={z.key}>
                      <rect
                        x={z.x} y={z.y} width={z.w} height={z.h} rx={10}
                        fill={z.color} stroke={isSel ? '#16a34a' : '#e5e7e0'} strokeWidth={isSel ? 2 : 0.6}
                        onMouseDown={(e) => startZoneMove(e, z)}
                        style={{ cursor: isSel || !drag ? 'move' : undefined }}
                      />
                      {isSel && (
                        <rect x={z.x - 1} y={z.y - 1} width={z.w + 2} height={z.h + 2} rx={11}
                          fill="none" stroke="#16a34a" strokeWidth={1} strokeDasharray="5,3" opacity={0.4} />
                      )}
                      <text x={z.x + 10} y={z.y + 16} fill={isSel ? '#16a34a' : '#c5c5b8'}
                        fontSize={8} fontWeight="700" letterSpacing="1.2" style={{ pointerEvents: 'none' }}>
                        {z.label.toUpperCase()}
                      </text>

                      {/* Resize handles */}
                      {isSel && HANDLES.map(h => {
                        const pos = handleXY(h, z);
                        return (
                          <rect key={h}
                            x={pos.x - HANDLE_R} y={pos.y - HANDLE_R}
                            width={HANDLE_R * 2} height={HANDLE_R * 2}
                            rx={2} fill="#fff" stroke="#16a34a" strokeWidth={1.5}
                            style={{ cursor: handleCursor(h) }}
                            onMouseDown={(e) => startZoneResize(e, z, h)}
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {/* ── Tables ── */}
                {tables.map(table => (
                  <EditTable key={table._id} table={table}
                    isSel={sel?.type === 'table' && sel.id === table._id}
                    onMouseDown={startTableDrag}
                  />
                ))}
              </svg>
            </div>
          )}
        </div>

        <div className="bg-white border-t border-[#e5e7e0] px-3 py-1.5 flex items-center gap-4 text-[10px] text-gray-400 shrink-0">
          <span>Grid: {GRID}px</span>
          <span>Canvas: {CANVAS_W}×{CANVAS_H}</span>
          <span className="ml-auto">Drag tables · Click zones to select · Drag handles to resize</span>
        </div>
      </div>

      {/* ══ Right panel (context-dependent) ══ */}
      {selTable && (
        <TableProps table={selTable} zones={zones} onChange={updateTableLocal} onDelete={deleteTable} onClose={() => setSel(null)} />
      )}
      {selZone && (
        <ZoneProps zone={selZone} onUpdate={updateZone} onDelete={deleteZone} onClose={() => setSel(null)} />
      )}

      {/* ══ Floor name modal ══ */}
      {floorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setFloorModal(null)}>
          <div className="bg-white rounded-xl shadow-xl p-5 w-80 space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-gray-900">
              {floorModal.mode === 'create' ? 'Create New Floor' : 'Rename Floor'}
            </h3>
            <input
              autoFocus
              className="input text-sm w-full"
              placeholder="Floor name (e.g. Rooftop, 1st Floor)"
              value={floorModal.name}
              onChange={e => setFloorModal(prev => ({ ...prev, name: e.target.value }))}
              onKeyDown={e => {
                if (e.key === 'Enter' && floorModal.name.trim()) {
                  if (floorModal.mode === 'create') createFloor(floorModal.name.trim());
                  else renameFloor(floorModal.floorId, floorModal.name.trim());
                  setFloorModal(null);
                }
              }}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setFloorModal(null)}
                className="px-3 py-1.5 text-xs font-medium text-gray-500 border border-[#e5e7e0] rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button
                disabled={!floorModal.name.trim()}
                onClick={() => {
                  if (floorModal.mode === 'create') createFloor(floorModal.name.trim());
                  else renameFloor(floorModal.floorId, floorModal.name.trim());
                  setFloorModal(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed">
                {floorModal.mode === 'create' ? 'Create' : 'Rename'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
