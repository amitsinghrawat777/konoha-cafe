import { useEffect, useState } from 'react';
import api from '../utils/api';
import { Badge } from '../components/ui/badge';
import Modal from '../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus, RefreshCw, Users } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

const SECTIONS = { main: 'Main Hall', window: 'Window Area', bar: 'Bar Area', private: 'Private Room' };

function TableShape({ table, onClick }) {
  const colors = {
    free:     { bg: '#22c55e22', border: '#22c55e', text: '#22c55e' },
    occupied: { bg: '#f9731622', border: '#f97316', text: '#f97316' },
    booked:   { bg: '#3b82f622', border: '#3b82f6', text: '#3b82f6' },
    reserved: { bg: '#a855f722', border: '#a855f7', text: '#a855f7' },
  }[table.status] || { bg: '#22c55e22', border: '#22c55e', text: '#22c55e' };

  const w = table.shape === 'rectangle' ? 80 : 56;
  const h = table.shape === 'rectangle' ? 44 : 56;
  const rx = table.shape === 'round' ? h / 2 : 8;

  return (
    <g transform={`translate(${table.position.x}, ${table.position.y})`} onClick={() => onClick(table)} style={{ cursor: 'pointer' }}>
      <rect x={0} y={0} width={w} height={h} rx={rx} fill={colors.bg} stroke={colors.border} strokeWidth={2} />
      <text x={w / 2} y={h / 2 - 5} textAnchor="middle" fill={colors.text} fontSize={11} fontWeight="600">T{table.number}</text>
      <text x={w / 2} y={h / 2 + 9} textAnchor="middle" fill="#9ca3af" fontSize={9}>{table.capacity}p</text>
    </g>
  );
}

export default function RestaurantMap() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({ number: '', capacity: 4, shape: 'square', section: 'main' });
  const { socket } = useSocket();

  useEffect(() => { fetchTables(); }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('tableStatusChanged', ({ tableId, status }) => {
      setTables(prev => prev.map(t => t._id === tableId ? { ...t, status } : t));
    });
    return () => socket.off('tableStatusChanged');
  }, [socket]);

  const fetchTables = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tables');
      setTables(res.data.data);
    } catch { toast.error('Failed to load tables'); }
    finally { setLoading(false); }
  };

  const handleStatusChange = async (status) => {
    try {
      await api.patch(`/tables/${selected._id}/status`, { status });
      setTables(prev => prev.map(t => t._id === selected._id ? { ...t, status } : t));
      setSelected(prev => ({ ...prev, status }));
      toast.success(`Table ${selected.number} → ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAddTable = async () => {
    const idx = tables.length;
    try {
      const res = await api.post('/tables', {
        ...form,
        capacity: +form.capacity,
        position: { x: 80 + (idx % 5) * 120, y: 80 + Math.floor(idx / 5) * 120 },
      });
      setTables(prev => [...prev, res.data.data]);
      setIsAddOpen(false);
      toast.success('Table added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add');
    }
  };

  const counts = tables.reduce((acc, t) => { acc[t.status] = (acc[t.status] || 0) + 1; return acc; }, {});

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900 font-bold text-lg">Restaurant Floor Map</h2>
          <p className="text-brand-muted text-sm">{tables.length} tables · Live view</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchTables} className="btn-secondary"><RefreshCw size={14} /></button>
          <button onClick={() => setIsAddOpen(true)} className="btn-primary"><Plus size={14} /> Add Table</button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-3 flex-wrap">
        {[
          { label: `Free (${counts.free || 0})`, variant: 'free' },
          { label: `Occupied (${counts.occupied || 0})`, variant: 'occupied' },
          { label: `Booked (${counts.booked || 0})`, variant: 'booked' },
          { label: `Reserved (${counts.reserved || 0})`, variant: 'reserved' },
        ].map(b => <Badge key={b.variant} label={b.label} variant={b.variant} />)}
      </div>

      <div className="card overflow-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <svg width="700" height="600" style={{ minWidth: 600 }}>
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f0f0ec" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="700" height="600" fill="url(#grid)" rx="8" />
            <text x="16" y="22" fill="#374151" fontSize="9" fontWeight="600" letterSpacing="1">KONOHA CAFE — FLOOR PLAN</text>
            {/* Section dividers */}
            <line x1="20" y1="40" x2="680" y2="40" stroke="#f0f0ec" strokeWidth="1" strokeDasharray="4,4" />
            <line x1="320" y1="40" x2="320" y2="580" stroke="#f0f0ec" strokeWidth="1" strokeDasharray="4,4" />
            <text x="30" y="60" fill="#374151" fontSize="9" fontWeight="500">WINDOW AREA</text>
            <text x="340" y="60" fill="#374151" fontSize="9" fontWeight="500">BAR SECTION</text>
            <text x="30" y="170" fill="#374151" fontSize="9" fontWeight="500">MAIN HALL</text>
            <text x="30" y="430" fill="#374151" fontSize="9" fontWeight="500">PRIVATE ROOM</text>
            {tables.map(table => (
              <TableShape key={table._id} table={table} onClick={t => { setSelected(t); setIsDetailOpen(true); }} />
            ))}
          </svg>
        )}
      </div>

      {/* Detail modal */}
      <Modal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} title={`Table ${selected?.number || ''}`} size="sm">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-brand-surface rounded-lg p-3">
                <p className="text-brand-muted text-xs">Capacity</p>
                <p className="text-gray-900 font-semibold flex items-center gap-1 mt-0.5"><Users size={13} /> {selected.capacity} people</p>
              </div>
              <div className="bg-brand-surface rounded-lg p-3">
                <p className="text-brand-muted text-xs">Section</p>
                <p className="text-gray-900 font-semibold mt-0.5 capitalize">{selected.section}</p>
              </div>
            </div>
            <div>
              <p className="label">Current Status</p>
              <Badge label={selected.status} variant={selected.status} />
            </div>
            <div>
              <p className="label">Change Status</p>
              <div className="grid grid-cols-2 gap-2">
                {['free', 'occupied', 'booked', 'reserved'].map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    disabled={s === selected.status}
                    className={`px-3 py-2 rounded-lg text-xs font-medium capitalize border transition-all
                      ${s === selected.status ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-90'}
                      ${s === 'free'     ? 'border-green-500  text-green-400  bg-green-500/10'  : ''}
                      ${s === 'occupied' ? 'border-orange-500 text-orange-400 bg-orange-500/10' : ''}
                      ${s === 'booked'   ? 'border-blue-500   text-blue-400   bg-blue-500/10'   : ''}
                      ${s === 'reserved' ? 'border-purple-500 text-purple-400 bg-purple-500/10' : ''}
                    `}
                  >{s}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add table modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Table" size="sm">
        <form onSubmit={handleAddTable} className="space-y-3">
          <div><label className="label">Table Number</label><input className="input" type="number" value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} required /></div>
          <div><label className="label">Capacity</label><input className="input" type="number" min={1} max={20} value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} required /></div>
          <div>
            <label className="label">Shape</label>
            <select className="input" value={form.shape} onChange={e => setForm({ ...form, shape: e.target.value })}>
              <option value="round">Round</option><option value="square">Square</option><option value="rectangle">Rectangle</option>
            </select>
          </div>
          <div>
            <label className="label">Section</label>
            <select className="input" value={form.section} onChange={e => setForm({ ...form, section: e.target.value })}>
              {Object.entries(SECTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Add Table</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
