import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Undo2, Redo2, ZoomIn, ZoomOut, X, ChevronDown, ChevronRight,
  RotateCcw, Save, Plus, Trash2, Users, Hash, Maximize2, Type,
  Layers, Pencil, Minimize2,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import useViewport from '../hooks/useViewport';

/* ═══ Constants ═══ */
const GRID     = 14;
const CANVAS_W = 700;
const CANVAS_H = 500;
const HANDLE_R = 5;
const MIN_ZONE = 56;

const snap = (v) => Math.round(v / GRID) * GRID;

/* ── Status palette (Clinical Connoisseur) ── */
const ST = {
  free:     { bg: '#ffffff', border: '#9df197', badge: '#1c6d25', text: '#005c15', chair: '#eaefec' },
  occupied: { bg: '#fff7ed', border: '#fdba74', badge: '#ea580c', text: '#9a3412', chair: '#ffeed6' },
  booked:   { bg: '#eff6ff', border: '#93c5fd', badge: '#3b82f6', text: '#1d4ed8', chair: '#dbeafe' },
  reserved: { bg: '#faf5ff', border: '#d8b4fe', badge: '#a855f7', text: '#6b21a8', chair: '#f3e8ff' },
};

/* ── Zone color presets ── */
const ZONE_COLORS = [
  { label: 'Green',   value: '#f1f4f2' },
  { label: 'Red',     value: '#fff1f2' },
  { label: 'Purple',  value: '#faf5ff' },
  { label: 'Orange',  value: '#fff7ed' },
  { label: 'Blue',    value: '#eff6ff' },
  { label: 'Cyan',    value: '#ecfeff' },
  { label: 'Yellow',  value: '#fefce8' },
  { label: 'Gray',    value: '#f8faf8' },
];

/* ── Default zones for new floors ── */
const DEFAULT_ZONES = [
  { key: 'section-1', label: 'Main Area', x: 16, y: 16, w: 400, h: 300, color: '#f1f4f2' },
];

/* ── Table palette ── */
const TABLE_PALETTE = [
  { label: 'Round 2p',  shape: 'round',     capacity: 2, emoji: '⭕' },
  { label: 'Round 4p',  shape: 'round',     capacity: 4, emoji: '⭕' },
  { label: 'Square 4p', shape: 'square',    capacity: 4, emoji: '⬜' },
  { label: 'Rect 6p',   shape: 'rectangle', capacity: 6, emoji: '▬'  },
  { label: 'Rect 8p',   shape: 'rectangle', capacity: 8, emoji: '▬'  },
];

/* ── Fixture definitions ── */
const FIXTURE_DEFS = {
  wall:          { w: 100, h: 8,  label: 'Wall',        emoji: '▔' },
  door:          { w: 40,  h: 40, label: 'Door',        emoji: '🚪' },
  'double-door': { w: 70,  h: 40, label: 'Double Door', emoji: '🚪' },
  window:        { w: 60,  h: 8,  label: 'Window',      emoji: '▭' },
  stairs:        { w: 60,  h: 80, label: 'Stairs',      emoji: '🪜' },
  pillar:        { w: 20,  h: 20, label: 'Pillar',      emoji: '⬤' },
  counter:       { w: 80,  h: 20, label: 'Counter',     emoji: '▬' },
  sink:          { w: 30,  h: 30, label: 'Sink',        emoji: '🚰' },
  wc:            { w: 30,  h: 40, label: 'WC',          emoji: '🚽' },
};

const ARCH_PALETTE = [
  { key: 'architecture', label: 'Architecture', items: [
    { type: 'wall' }, { type: 'door' }, { type: 'double-door' },
    { type: 'window' }, { type: 'stairs' }, { type: 'pillar' },
  ]},
  { key: 'fixtures', label: 'Fixtures', items: [
    { type: 'counter' }, { type: 'sink' }, { type: 'wc' },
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

/* ═══ Fixture SVG shape renderers ═══ */
export function FixtureShape({ type, w, h }) {
  const col = '#6b7280';
  const fill = '#d1d5db';

  switch (type) {
    case 'wall':
      return <rect x={0} y={0} width={w} height={h} fill="#374151" rx={1} />;

    case 'door': {
      const r = Math.min(w, h) * 0.85;
      return (
        <g>
          <rect x={0} y={h - 3} width={3} height={3} fill={col} />
          <line x1={0} y1={h} x2={0} y2={h - r} stroke={col} strokeWidth={2} />
          <path d={`M 0 ${h - r} A ${r} ${r} 0 0 1 ${r} ${h}`}
            fill="none" stroke={col} strokeWidth={1.5} strokeDasharray="3,2" />
          <line x1={0} y1={h} x2={r} y2={h} stroke={col} strokeWidth={2} />
        </g>
      );
    }

    case 'double-door': {
      const r = Math.min(w / 2, h) * 0.85;
      const cx = w / 2;
      return (
        <g>
          <line x1={0} y1={h} x2={cx} y2={h} stroke={col} strokeWidth={2} />
          <line x1={cx} y1={h} x2={w} y2={h} stroke={col} strokeWidth={2} />
          <line x1={0} y1={h} x2={0} y2={h - r} stroke={col} strokeWidth={2} />
          <line x1={w} y1={h} x2={w} y2={h - r} stroke={col} strokeWidth={2} />
          <path d={`M 0 ${h - r} A ${r} ${r} 0 0 1 ${cx} ${h}`}
            fill="none" stroke={col} strokeWidth={1.5} strokeDasharray="3,2" />
          <path d={`M ${w} ${h - r} A ${r} ${r} 0 0 0 ${cx} ${h}`}
            fill="none" stroke={col} strokeWidth={1.5} strokeDasharray="3,2" />
        </g>
      );
    }

    case 'window':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#e5e7eb" stroke={col} strokeWidth={1} />
          <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={col} strokeWidth={0.8} />
          <line x1={w * 0.15} y1={1} x2={w * 0.15} y2={h - 1} stroke={col} strokeWidth={0.6} />
          <line x1={w * 0.5} y1={1} x2={w * 0.5} y2={h - 1} stroke={col} strokeWidth={0.6} />
          <line x1={w * 0.85} y1={1} x2={w * 0.85} y2={h - 1} stroke={col} strokeWidth={0.6} />
        </g>
      );

    case 'stairs': {
      const steps = 6;
      const stepH = h / steps;
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#f3f4f6" stroke={col} strokeWidth={1.2} rx={2} />
          {Array.from({ length: steps - 1 }, (_, i) => (
            <line key={i} x1={2} y1={stepH * (i + 1)} x2={w - 2} y2={stepH * (i + 1)}
              stroke={col} strokeWidth={0.8} />
          ))}
          <polygon points={`${w / 2 - 4},${h * 0.15} ${w / 2 + 4},${h * 0.15} ${w / 2},${h * 0.05}`}
            fill={col} />
        </g>
      );
    }

    case 'pillar': {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2;
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fill} stroke={col} strokeWidth={1.5} />
          <line x1={cx - r * 0.5} y1={cy} x2={cx + r * 0.5} y2={cy} stroke={col} strokeWidth={0.8} />
          <line x1={cx} y1={cy - r * 0.5} x2={cx} y2={cy + r * 0.5} stroke={col} strokeWidth={0.8} />
        </g>
      );
    }

    case 'counter':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#e5e7eb" stroke={col} strokeWidth={1.2} rx={2} />
          <line x1={0} y1={3} x2={w} y2={3} stroke={col} strokeWidth={1.5} />
        </g>
      );

    case 'sink': {
      const cx = w / 2, cy = h / 2;
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#f3f4f6" stroke={col} strokeWidth={1.2} rx={3} />
          <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.3} fill="none" stroke={col} strokeWidth={1} />
          <circle cx={cx} cy={cy - Math.min(w, h) * 0.12} r={1.5} fill={col} />
        </g>
      );
    }

    case 'wc': {
      const cx = w / 2;
      return (
        <g>
          <rect x={2} y={h * 0.3} width={w - 4} height={h * 0.7 - 2} fill="#f3f4f6" stroke={col} strokeWidth={1.2} rx={4} />
          <ellipse cx={cx} cy={h * 0.2} rx={w * 0.25} ry={h * 0.15} fill="#f3f4f6" stroke={col} strokeWidth={1} />
          <rect x={w * 0.15} y={0} width={w * 0.7} height={h * 0.12} fill={fill} stroke={col} strokeWidth={0.8} rx={2} />
        </g>
      );
    }

    default:
      return <rect x={0} y={0} width={w} height={h} fill={fill} stroke={col} strokeWidth={1} rx={3} />;
  }
}

/* ═══ Editable fixture on canvas ═══ */
function EditFixture({ fixture, isSel, onMouseDown }) {
  const { w, h } = fixture;
  const cx = w / 2, cy = h / 2;
  return (
    <g transform={`translate(${fixture.x}, ${fixture.y})`}
      onMouseDown={(e) => onMouseDown(e, fixture)} style={{ cursor: 'grab' }}>
      <g transform={`rotate(${fixture.rotation || 0}, ${cx}, ${cy})`}>
        <FixtureShape type={fixture.type} w={w} h={h} />
      </g>
      {isSel && (
        <rect x={-3} y={-3} width={w + 6} height={h + 6} rx={3}
          fill="none" stroke="#2563eb" strokeWidth={1.5} strokeDasharray="4,2" />
      )}
      {fixture.label && (
        <text x={cx} y={h + 10} textAnchor="middle" fill="#6b7280" fontSize={7} fontWeight="600">
          {fixture.label}
        </text>
      )}
    </g>
  );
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
      <text x={12} y={15.5} textAnchor="middle" fill="#fff" fontSize={table.name && table.name.length > 2 ? 6 : 8} fontWeight="700">{table.name || table.number}</text>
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
        <h3 className="text-sm font-semibold text-gray-900">Table {table.name ? `${table.name} (#${table.number})` : `#${table.number}`}</h3>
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
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Name (Optional)</label>
          <div className="flex items-center gap-2">
            <Type size={13} className="text-gray-400" />
            <input type="text" className="input text-sm flex-1" placeholder="e.g. IT1"
              value={table.name || ''} onChange={e => update('name', e.target.value)} />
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
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Name</label>
          <div className="flex items-center gap-2">
            <Type size={13} className="text-gray-400" />
            <input className="input text-sm flex-1" value={zone.label}
              onChange={e => onUpdate({ ...zone, label: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Key (ID)</label>
          <input className="input text-sm text-gray-500" value={zone.key}
            onChange={e => onUpdate({ ...zone, key: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
          <p className="text-[9px] text-gray-400 mt-0.5">Used when assigning tables</p>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Color</label>
          <div className="grid grid-cols-4 gap-1.5">
            {ZONE_COLORS.map(c => (
              <button key={c.value} onClick={() => onUpdate({ ...zone, color: c.value })}
                title={c.label}
                className={`w-full aspect-square rounded-lg border-2 transition-all ${
                  zone.color === c.value ? 'border-green-500 scale-110 shadow-sm' : 'border-transparent hover:border-gray-300'
                }`}
                style={{ backgroundColor: c.value }} />
            ))}
          </div>
        </div>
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

/* ═══ Fixture properties panel ═══ */
function FixtureProps({ fixture, onUpdate, onDelete, onClose }) {
  const def = FIXTURE_DEFS[fixture.type] || {};
  const update = (key, val) => onUpdate(fixture.id, { ...fixture, [key]: val });
  return (
    <div className="w-56 shrink-0 bg-white border-l border-[#e5e7e0] flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7e0]">
        <h3 className="text-sm font-semibold text-gray-900">{def.label || fixture.type}</h3>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-md text-gray-400"><X size={14} /></button>
      </div>
      <div className="p-4 space-y-3 flex-1">
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Label</label>
          <input className="input text-sm" value={fixture.label || ''} placeholder="Optional label"
            onChange={e => update('label', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">Rotation</label>
          <div className="flex gap-1">
            {[0, 90, 180, 270].map(deg => (
              <button key={deg} onClick={() => update('rotation', deg)}
                className={`flex-1 text-xs py-1.5 rounded-lg border transition-all ${
                  (fixture.rotation || 0) === deg
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold'
                    : 'border-[#e5e7e0] text-gray-500 hover:border-gray-300'
                }`}>{deg}°</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Position</label>
          <div className="flex gap-2">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">X</span>
              <input type="number" className="input text-xs flex-1" value={Math.round(fixture.x)}
                onChange={e => update('x', Number(e.target.value))} />
            </div>
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">Y</span>
              <input type="number" className="input text-xs flex-1" value={Math.round(fixture.y)}
                onChange={e => update('y', Number(e.target.value))} />
            </div>
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Size</label>
          <div className="flex gap-2">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">W</span>
              <input type="number" min={8} className="input text-xs flex-1" value={Math.round(fixture.w)}
                onChange={e => update('w', Math.max(8, Number(e.target.value)))} />
            </div>
            <div className="flex items-center gap-1 flex-1">
              <span className="text-xs text-gray-400">H</span>
              <input type="number" min={8} className="input text-xs flex-1" value={Math.round(fixture.h)}
                onChange={e => update('h', Math.max(8, Number(e.target.value)))} />
            </div>
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Preview</label>
          <div className="flex items-center justify-center bg-gray-50 rounded-lg border border-[#e5e7e0] p-3">
            <svg width={Math.min(fixture.w, 120)} height={Math.min(fixture.h, 80)}
              viewBox={`0 0 ${fixture.w} ${fixture.h}`}>
              <g transform={`rotate(${fixture.rotation || 0}, ${fixture.w / 2}, ${fixture.h / 2})`}>
                <FixtureShape type={fixture.type} w={fixture.w} h={fixture.h} />
              </g>
            </svg>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 border-t border-[#e5e7e0]">
        <button onClick={() => onDelete(fixture.id)}
          className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 border border-red-200 rounded-lg py-2 hover:bg-red-50 transition-colors">
          <Trash2 size={12} /> Delete fixture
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
  const [fixtures,  setFixtures]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [sel,       setSel]       = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [dirty,     setDirty]     = useState(false);
  const [history,   setHistory]   = useState([]);
  const [hIdx,      setHIdx]      = useState(-1);
  const [drag,      setDrag]      = useState(null);
  const [openSections, setOpenSections] = useState({ tables: true, sections: true });
  const [floorModal,   setFloorModal]   = useState(null);
  const svgRef = useRef(null);
  const vp = useViewport(svgRef, CANVAS_W, CANVAS_H, { disabled: !!drag });

  const tables = allTables.filter(t => t.floor === activeFloorKey);

  /* ── Load ── */
  useEffect(() => {
    Promise.all([api.get('/floors'), api.get('/tables')])
      .then(([floorsRes, tablesRes]) => {
        const floorData = floorsRes.data.data;
        setFloors(floorData);
        setAllTables(tablesRes.data.data);
        if (floorData.length > 0) {
          const first = floorData[0];
          setActiveFloorKey(first.key);
          setZones(first.zones || []);
          setFixtures(first.fixtures || []);
          const ft = tablesRes.data.data.filter(t => t.floor === first.key);
          pushHistDirect({ tables: ft, zones: first.zones || [], fixtures: first.fixtures || [] });
        }
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const switchFloor = (key) => {
    if (key === activeFloorKey) return;
    setActiveFloorKey(key);
    const floor = floors.find(f => f.key === key);
    const fz = floor?.zones || [], ff = floor?.fixtures || [];
    setZones(fz); setFixtures(ff); setSel(null); setDirty(false);
    const ft = allTables.filter(t => t.floor === key);
    setHistory([{ tables: JSON.parse(JSON.stringify(ft)), zones: JSON.parse(JSON.stringify(fz)), fixtures: JSON.parse(JSON.stringify(ff)) }]);
    setHIdx(0);
  };

  /* ── History ── */
  const pushHistDirect = (snapshot) => { setHistory([JSON.parse(JSON.stringify(snapshot))]); setHIdx(0); };

  const pushHist = useCallback((snapshot) => {
    setHistory(prev => {
      const next = [...prev.slice(0, hIdx + 1), JSON.parse(JSON.stringify(snapshot))];
      setHIdx(next.length - 1);
      return next.slice(-30);
    });
  }, [hIdx]);

  const undo = () => {
    if (hIdx <= 0) return;
    const p = history[hIdx - 1];
    setAllTables(at => [...at.filter(t => t.floor !== activeFloorKey), ...JSON.parse(JSON.stringify(p.tables))]);
    setZones(JSON.parse(JSON.stringify(p.zones)));
    setFixtures(JSON.parse(JSON.stringify(p.fixtures)));
    setHIdx(hIdx - 1); setDirty(true);
  };
  const redo = () => {
    if (hIdx >= history.length - 1) return;
    const n = history[hIdx + 1];
    setAllTables(at => [...at.filter(t => t.floor !== activeFloorKey), ...JSON.parse(JSON.stringify(n.tables))]);
    setZones(JSON.parse(JSON.stringify(n.zones)));
    setFixtures(JSON.parse(JSON.stringify(n.fixtures)));
    setHIdx(hIdx + 1); setDirty(true);
  };

  /* ── SVG coords ── */
  const toSVG = useCallback((cx, cy) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = cx; pt.y = cy;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const detectSection = useCallback((px, py) => {
    for (const z of zones) { if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) return z.key; }
    return zones[0]?.key || 'main';
  }, [zones]);

  /* ══════ Drag ══════ */
  const startTableDrag = (e, table) => {
    if (e.button !== 0 || vp.isPanMode) return;
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'table', id: table._id, ox: x - table.position.x, oy: y - table.position.y });
    setSel({ type: 'table', id: table._id });
  };
  const startFixtureDrag = (e, fixture) => {
    if (e.button !== 0 || vp.isPanMode) return;
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'fixture', id: fixture.id, ox: x - fixture.x, oy: y - fixture.y });
    setSel({ type: 'fixture', id: fixture.id });
  };
  const startZoneMove = (e, zone) => {
    if (e.button !== 0 || vp.isPanMode) return;
    e.preventDefault(); e.stopPropagation();
    const { x, y } = toSVG(e.clientX, e.clientY);
    setDrag({ type: 'zone-move', key: zone.key, ox: x - zone.x, oy: y - zone.y });
    setSel({ type: 'zone', id: zone.key });
  };
  const startZoneResize = (e, zone, handle) => {
    if (e.button !== 0 || vp.isPanMode) return;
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
        t._id === drag.id ? { ...t, position: { x: Math.max(0, Math.min(CANVAS_W - 50, nx)), y: Math.max(0, Math.min(CANVAS_H - 50, ny)) }, section: detectSection(nx, ny) } : t
      ));
    }
    if (drag.type === 'fixture') {
      const nx = snap(x - drag.ox), ny = snap(y - drag.oy);
      setFixtures(prev => prev.map(f =>
        f.id === drag.id ? { ...f, x: Math.max(0, Math.min(CANVAS_W - f.w, nx)), y: Math.max(0, Math.min(CANVAS_H - f.h, ny)) } : f
      ));
    }
    if (drag.type === 'zone-move') {
      const nx = snap(x - drag.ox), ny = snap(y - drag.oy);
      setZones(prev => prev.map(z =>
        z.key === drag.key ? { ...z, x: Math.max(0, Math.min(CANVAS_W - z.w, nx)), y: Math.max(0, Math.min(CANVAS_H - z.h, ny)) } : z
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
    if (drag) pushHist({ tables, zones, fixtures });
    setDrag(null);
  }, [drag, tables, zones, fixtures, pushHist]);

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
        section: zones[0]?.key || 'main', floor: activeFloorKey,
        position: { x: snap(200 + Math.random() * 200), y: snap(200 + Math.random() * 100) }, status: 'free',
      });
      const c = res.data.data;
      setAllTables(prev => [...prev, c]);
      pushHist({ tables: [...tables, c], zones, fixtures });
      setSel({ type: 'table', id: c._id });
      toast.success(`Table ${c.number} added`);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const deleteTable = async (id) => {
    if (!confirm('Delete this table?')) return;
    try {
      await api.delete(`/tables/${id}`);
      setAllTables(prev => prev.filter(t => t._id !== id));
      pushHist({ tables: tables.filter(t => t._id !== id), zones, fixtures });
      if (sel?.id === id) setSel(null);
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  const updateTableLocal = (id, updated) => { setAllTables(prev => prev.map(t => t._id === id ? updated : t)); setDirty(true); };

  /* ── Fixture CRUD ── */
  const addFixture = (template) => {
    const def = FIXTURE_DEFS[template.type];
    if (!def) return;
    const nf = {
      id: 'fx-' + Date.now(), type: template.type,
      x: snap(150 + Math.random() * 200), y: snap(150 + Math.random() * 100),
      w: def.w, h: def.h, rotation: 0, label: '',
    };
    setFixtures(prev => [...prev, nf]);
    setSel({ type: 'fixture', id: nf.id });
    setDirty(true);
    pushHist({ tables, zones, fixtures: [...fixtures, nf] });
    toast.success(`${def.label} added`);
  };

  const deleteFixture = (id) => {
    if (!confirm('Delete this fixture?')) return;
    const next = fixtures.filter(f => f.id !== id);
    setFixtures(next);
    if (sel?.id === id) setSel(null);
    setDirty(true);
    pushHist({ tables, zones, fixtures: next });
    toast.success('Fixture deleted');
  };

  const updateFixtureLocal = (id, updated) => { setFixtures(prev => prev.map(f => f.id === id ? updated : f)); setDirty(true); };

  /* ── Zone CRUD ── */
  const addZone = () => {
    const idx = zones.length + 1;
    const nz = { key: `section-${idx}`, label: `New Section ${idx}`,
      x: snap(50 + Math.random() * 100), y: snap(50 + Math.random() * 100),
      w: 200, h: 140, color: ZONE_COLORS[idx % ZONE_COLORS.length].value };
    setZones(prev => [...prev, nz]);
    setSel({ type: 'zone', id: nz.key }); setDirty(true);
    pushHist({ tables, zones: [...zones, nz], fixtures });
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
    setZones(next); setSel(null); setDirty(true);
    pushHist({ tables, zones: next, fixtures });
    toast.success('Section deleted');
  };

  /* ── Floor CRUD ── */
  const createFloor = async (name) => {
    try {
      const res = await api.post('/floors', { name, key: 'floor-' + Date.now(), order: floors.length, zones: DEFAULT_ZONES, fixtures: [] });
      const nf = res.data.data;
      setFloors(prev => [...prev, nf]);
      switchFloor(nf.key);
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
      const tablesRes = await api.get('/tables');
      setAllTables(tablesRes.data.data);
      if (activeFloorKey === floors.find(f => f._id === floorId)?.key) switchFloor(remaining[0].key);
      toast.success('Floor deleted');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  /* ── Save ── */
  const saveAll = async () => {
    setSaving(true);
    try {
      await Promise.all(tables.map(t =>
        api.put(`/tables/${t._id}`, { name: t.name, number: t.number, capacity: t.capacity, shape: t.shape, section: t.section, position: t.position, status: t.status, floor: t.floor })
      ));
      const af = floors.find(f => f.key === activeFloorKey);
      if (af) {
        const res = await api.put(`/floors/${af._id}`, { zones, fixtures });
        setFloors(prev => prev.map(f => f._id === af._id ? res.data.data : f));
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
      setFixtures(JSON.parse(JSON.stringify(o.fixtures)));
      setHIdx(0); setDirty(false); setSel(null);
    }
  };

  /* ── Derived ── */
  const selTable   = sel?.type === 'table'   ? tables.find(t => t._id === sel.id)  : null;
  const selZone    = sel?.type === 'zone'    ? zones.find(z => z.key === sel.id)    : null;
  const selFixture = sel?.type === 'fixture' ? fixtures.find(f => f.id === sel.id)  : null;
  const cursorStyle = vp.isPanning ? 'grabbing' : vp.isPanMode ? 'grab' : drag ? (drag.type === 'zone-resize' ? handleCursor(drag.handle) : 'grabbing') : 'default';

  /* ═══════════════ RENDER ═══════════════ */
  return (
    <div className="flex animate-fade-in -m-5 overflow-hidden" style={{ height: 'calc(100vh - 64px)' }}>
      {/* ══ Left palette ══ */}
      <div className="w-56 shrink-0 bg-[#ffffff] border-r border-[#dde4e1] flex flex-col overflow-hidden">
        <div className="px-4 py-4 border-b border-[#dde4e1] shrink-0">
          <h2 className="text-base font-manrope font-extrabold text-[#2d3432]">Elements</h2>
          <p className="text-xs font-medium text-[#59615f] mt-0.5">Click to add to canvas</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Floors */}
          <div className="border-b border-[#f3f4f6]">
            <div className="flex items-center gap-2 px-3 py-2">
              <Layers size={11} className="text-gray-400" />
              <span className="text-xs font-semibold text-gray-700 flex-1">Floors</span>
              <span className="text-[10px] text-gray-300">{floors.length}</span>
            </div>
            <div className="px-2 pb-2 space-y-0.5">
              {floors.map(f => (
                <div key={f._id} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-all ${
                  activeFloorKey === f.key ? 'bg-green-50 border border-green-300 text-green-700 font-medium' : 'hover:bg-gray-50 text-gray-600 border border-transparent cursor-pointer'
                }`}>
                  <button className="flex-1 text-left truncate" onClick={() => switchFloor(f.key)}>{f.name}</button>
                  <button onClick={() => setFloorModal({ mode: 'rename', floorId: f._id, name: f.name })}
                    className="p-0.5 hover:bg-gray-200 rounded text-gray-400 hover:text-gray-600" title="Rename"><Pencil size={10} /></button>
                  {floors.length > 1 && (
                    <button onClick={() => deleteFloor(f._id)}
                      className="p-0.5 hover:bg-red-100 rounded text-gray-400 hover:text-red-500" title="Delete"><Trash2 size={10} /></button>
                  )}
                </div>
              ))}
              <button onClick={() => setFloorModal({ mode: 'create', name: '' })}
                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-green-600 hover:bg-green-50 transition-colors font-medium">
                <Plus size={12} /> Add floor
              </button>
            </div>
          </div>

          {/* Sections */}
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
                  <button key={z.key} onClick={() => setSel({ type: 'zone', id: z.key })}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-all text-xs ${
                      sel?.type === 'zone' && sel.id === z.key ? 'bg-green-50 border border-green-300 text-green-700 font-medium' : 'hover:bg-gray-50 text-gray-600 border border-transparent'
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

          {/* Tables */}
          <div className="border-b border-[#f3f4f6]">
            <button onClick={() => setOpenSections(p => ({ ...p, tables: !p.tables }))}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors text-left">
              {openSections.tables ? <ChevronDown size={11} className="text-gray-400" /> : <ChevronRight size={11} className="text-gray-400" />}
              <span className="text-xs font-semibold text-gray-700">Tables</span>
              <span className="ml-auto text-[10px] text-gray-300">{TABLE_PALETTE.length}</span>
            </button>
            {openSections.tables && (
              <div className="grid grid-cols-2 gap-1 px-2 pb-2">
                {TABLE_PALETTE.map(item => (
                  <button key={item.label} onClick={() => addTable(item)}
                    className="flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg border border-[#e5e7e0] bg-white hover:border-green-300 hover:bg-green-50 cursor-pointer transition-all select-none active:scale-95"
                    title={`Add ${item.label}`}>
                    <span className="text-base leading-none">{item.emoji}</span>
                    <span className="text-[9px] text-gray-500 text-center leading-tight">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Architecture & Fixtures */}
          {ARCH_PALETTE.map(section => {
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
                    {section.items.map(item => {
                      const def = FIXTURE_DEFS[item.type];
                      return (
                        <button key={item.type} onClick={() => addFixture(item)}
                          className="flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg border border-[#e5e7e0] bg-white hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-all select-none active:scale-95"
                          title={`Add ${def.label}`}>
                          <span className="text-base leading-none">{def.emoji}</span>
                          <span className="text-[9px] text-gray-500 text-center leading-tight">{def.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-3 py-2.5 border-t border-[#e5e7e0] bg-gray-50 shrink-0">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{tables.length} tables</span>
            <span>{fixtures.length} fixtures</span>
            <span>{zones.length} zones</span>
          </div>
        </div>
      </div>

      {/* ══ Canvas ══ */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#f1f4f2]">
        {/* Toolbar */}
        <div className="bg-[#ffffff] border-b border-[#dde4e1] px-5 py-3 flex items-center gap-2 shrink-0">
          {floors.length > 1 && (
            <>
              <div className="flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
                {floors.map(f => (
                  <button key={f.key} onClick={() => switchFloor(f.key)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                      activeFloorKey === f.key ? 'bg-green-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}><Layers size={10} />{f.name}</button>
                ))}
              </div>
              <div className="w-px h-5 bg-gray-200 mx-0.5" />
            </>
          )}
          <button onClick={undo} disabled={hIdx <= 0} title="Undo"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><Undo2 size={14} /></button>
          <button onClick={redo} disabled={hIdx >= history.length - 1} title="Redo"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><Redo2 size={14} /></button>
          <div className="w-px h-5 bg-gray-200 mx-0.5" />
          <button onClick={reset} title="Reset"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"><RotateCcw size={13} /></button>
          {dirty && <span className="text-[10px] text-orange-500 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full ml-1 animate-pulse">Unsaved</span>}
          <div className="flex-1" />
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg px-2 py-1">
            <button onClick={vp.zoomOut} className="p-0.5 text-gray-500 hover:text-gray-900"><ZoomOut size={12} /></button>
            <span className="text-[10px] font-mono text-gray-600 w-8 text-center">{vp.zoomPercent}%</span>
            <button onClick={vp.zoomIn} className="p-0.5 text-gray-500 hover:text-gray-900"><ZoomIn size={12} /></button>
          </div>
          <button onClick={vp.resetZoom} title="Reset zoom"
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"><Maximize2 size={12} /></button>
          <button onClick={() => {
            const allX = [], allY = [];
            tables.forEach(t => { allX.push(t.position.x, t.position.x + 56); allY.push(t.position.y, t.position.y + 56); });
            zones.forEach(z => { allX.push(z.x, z.x + z.w); allY.push(z.y, z.y + z.h); });
            fixtures.forEach(f => { allX.push(f.x, f.x + f.w); allY.push(f.y, f.y + f.h); });
            if (!allX.length) { vp.resetZoom(); return; }
            vp.fitExtents({ minX: Math.min(...allX), minY: Math.min(...allY), maxX: Math.max(...allX), maxY: Math.max(...allY) });
          }} title="Fit all content"
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"><Minimize2 size={12} /></button>
          <button onClick={saveAll} disabled={saving || !dirty}
            className="flex items-center gap-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg transition-colors shadow-sm">
            <Save size={12} /> {saving ? 'Saving…' : 'Save'}
          </button>
          <Link to="/floor-map" title="Exit"
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors ml-0.5"><X size={14} /></Link>
        </div>

        {/* SVG Canvas */}
        <div className="flex-1 overflow-hidden p-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-7 h-7 border-2 border-[#1c6d25] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
              <svg ref={svgRef} width="100%" height="100%" viewBox={vp.viewBox}
                className="rounded-2xl border border-[#e5e7e0] bg-white select-none"
                style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.06)', cursor: cursorStyle }}
                onMouseDown={vp.handlers.onMouseDown}
                onClick={(e) => { if (vp.didPanRef.current) return; if (e.target === svgRef.current?.querySelector('[data-bg]') || e.target.dataset.bg) { if (!drag) setSel(null); } }}>
                <defs>
                  <pattern id="egrid" width={GRID * 2} height={GRID * 2} patternUnits="userSpaceOnUse">
                    <path d={`M ${GRID*2} 0 L 0 0 0 ${GRID*2}`} fill="none" stroke="#f3f4f6" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect data-bg="true" width={CANVAS_W} height={CANVAS_H} fill="url(#egrid)" rx="16" />

                {/* Zones */}
                {zones.map(z => {
                  const isSel = sel?.type === 'zone' && sel.id === z.key;
                  return (
                    <g key={z.key}>
                      <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={10}
                        fill={z.color} stroke={isSel ? '#16a34a' : '#e5e7e0'} strokeWidth={isSel ? 2 : 0.6}
                        onMouseDown={(e) => startZoneMove(e, z)} style={{ cursor: isSel || !drag ? 'move' : undefined }} />
                      {isSel && <rect x={z.x - 1} y={z.y - 1} width={z.w + 2} height={z.h + 2} rx={11}
                        fill="none" stroke="#16a34a" strokeWidth={1} strokeDasharray="5,3" opacity={0.4} />}
                      <text x={z.x + 10} y={z.y + 16} fill={isSel ? '#16a34a' : '#c5c5b8'}
                        fontSize={8} fontWeight="700" letterSpacing="1.2" style={{ pointerEvents: 'none' }}>
                        {z.label.toUpperCase()}
                      </text>
                      {isSel && HANDLES.map(h => {
                        const pos = handleXY(h, z);
                        return (
                          <rect key={h} x={pos.x - HANDLE_R} y={pos.y - HANDLE_R}
                            width={HANDLE_R * 2} height={HANDLE_R * 2} rx={2}
                            fill="#fff" stroke="#16a34a" strokeWidth={1.5}
                            style={{ cursor: handleCursor(h) }}
                            onMouseDown={(e) => startZoneResize(e, z, h)} />
                        );
                      })}
                    </g>
                  );
                })}

                {/* Fixtures */}
                {fixtures.map(fx => (
                  <EditFixture key={fx.id} fixture={fx}
                    isSel={sel?.type === 'fixture' && sel.id === fx.id}
                    onMouseDown={startFixtureDrag} />
                ))}

                {/* Tables */}
                {tables.map(table => (
                  <EditTable key={table._id} table={table}
                    isSel={sel?.type === 'table' && sel.id === table._id}
                    onMouseDown={startTableDrag} />
                ))}
              </svg>
          )}
        </div>

        <div className="bg-white border-t border-[#e5e7e0] px-3 py-1.5 flex items-center gap-4 text-[10px] text-gray-400 shrink-0">
          <span>Grid: {GRID}px</span>
          <span>Canvas: {CANVAS_W}×{CANVAS_H}</span>
          <span>Zoom: {vp.zoomPercent}%</span>
          <span className="ml-auto">Scroll to zoom · Space+drag or middle-click to pan · Drag elements to move</span>
        </div>
      </div>

      {/* ══ Right panels ══ */}
      {selTable && <TableProps table={selTable} zones={zones} onChange={updateTableLocal} onDelete={deleteTable} onClose={() => setSel(null)} />}
      {selZone && <ZoneProps zone={selZone} onUpdate={updateZone} onDelete={deleteZone} onClose={() => setSel(null)} />}
      {selFixture && <FixtureProps fixture={selFixture} onUpdate={updateFixtureLocal} onDelete={deleteFixture} onClose={() => setSel(null)} />}

      {/* ══ Floor modal ══ */}
      {floorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setFloorModal(null)}>
          <div className="bg-white rounded-xl shadow-xl p-5 w-80 space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-gray-900">
              {floorModal.mode === 'create' ? 'Create New Floor' : 'Rename Floor'}
            </h3>
            <input autoFocus className="input text-sm w-full" placeholder="Floor name (e.g. Rooftop, 1st Floor)"
              value={floorModal.name} onChange={e => setFloorModal(prev => ({ ...prev, name: e.target.value }))}
              onKeyDown={e => {
                if (e.key === 'Enter' && floorModal.name.trim()) {
                  if (floorModal.mode === 'create') createFloor(floorModal.name.trim());
                  else renameFloor(floorModal.floorId, floorModal.name.trim());
                  setFloorModal(null);
                }
              }} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setFloorModal(null)}
                className="px-3 py-1.5 text-xs font-medium text-gray-500 border border-[#e5e7e0] rounded-lg hover:bg-gray-50">Cancel</button>
              <button disabled={!floorModal.name.trim()}
                onClick={() => { if (floorModal.mode === 'create') createFloor(floorModal.name.trim()); else renameFloor(floorModal.floorId, floorModal.name.trim()); setFloorModal(null); }}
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
