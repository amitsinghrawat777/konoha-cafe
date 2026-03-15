import { useState, useEffect, useCallback } from 'react';
import { Plus, Users, RefreshCw, Edit2, Trash2, X } from 'lucide-react';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

const STATUS_CONFIG = {
  free:       { label: 'Free',        dot: 'bg-green-400',  ring: 'border-green-500/30',  bg: 'bg-green-500/5',  text: 'text-green-400'  },
  occupied:   { label: 'Occupied',    dot: 'bg-orange-400', ring: 'border-orange-500/30', bg: 'bg-orange-500/5', text: 'text-orange-400' },
  booked:     { label: 'Booked',      dot: 'bg-blue-400',   ring: 'border-blue-500/30',   bg: 'bg-blue-500/5',   text: 'text-blue-400'   },
  reserved:   { label: 'Reserved',    dot: 'bg-purple-400', ring: 'border-purple-500/30', bg: 'bg-purple-500/5', text: 'text-purple-400' },
};

const SECTIONS = ['all', 'main', 'window', 'bar', 'private'];

function TableCard({ table, onStatusChange, onEdit, onDelete }) {
  const cfg = STATUS_CONFIG[table.status] || STATUS_CONFIG.free;
  const tableNum = table.number ?? table.tableNumber;
  return (
    <div className={`card border ${cfg.ring} ${cfg.bg} p-4 flex flex-col gap-3 hover:scale-[1.01] transition-transform`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 ${cfg.dot} rounded-full`} />
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider capitalize">
              {table.section}
            </span>
          </div>
          <h3 className="text-xl font-bold text-white mt-0.5">T{tableNum}</h3>
          {table.name && <p className="text-xs text-gray-400">{table.name}</p>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(table)} className="btn-ghost p-1.5"><Edit2 size={12} /></button>
          <button onClick={() => onDelete(table._id)} className="btn-ghost p-1.5 text-red-400 hover:text-red-300">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-gray-500">
          <Users size={13} />
          <span className="text-xs">{table.capacity} seats</span>
          <span className="text-gray-500">·</span>
          <span className="text-xs text-gray-400 capitalize">{table.shape}</span>
        </div>
        <span className={`badge ${cfg.text} border border-current/30 capitalize bg-transparent`}>
          {cfg.label}
        </span>
      </div>

      {/* Status quick-change bar */}
      <div className="flex gap-1.5 pt-1 border-t border-[#e5e7e0]">
        {Object.entries(STATUS_CONFIG).map(([status, s]) => (
          <button
            key={status}
            onClick={() => onStatusChange(table._id, status)}
            title={s.label}
            className={`flex-1 h-1.5 rounded-full transition-all ${
              table.status === status ? s.dot : 'bg-[#e5e7e0] hover:bg-[#3d3d4d]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function TableModal({ table, onSave, onClose }) {
  const [form, setForm] = useState(
    table
      ? { ...table, number: table.number ?? table.tableNumber }
      : { number: '', capacity: 4, section: 'main', shape: 'square', status: 'free', name: '' }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, number: Number(form.number), capacity: Number(form.capacity) });
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving table');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md p-6 animate-slide-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">{table ? 'Edit Table' : 'Add Table'}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Table Number *</label>
              <input type="number" className="input" required min="1"
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Capacity *</label>
              <input type="number" className="input" required min="1" max="20"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Name (optional)</label>
            <input className="input" placeholder="e.g. Hokage's Corner"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Section</label>
              <select className="input" value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}>
                {['main', 'window', 'bar', 'private'].map((s) => (
                  <option key={s} value={s} className="bg-gray-50 capitalize">
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Shape</label>
              <select className="input" value={form.shape}
                onChange={(e) => setForm({ ...form, shape: e.target.value })}>
                {['square', 'round', 'rectangle'].map((s) => (
                  <option key={s} value={s} className="bg-gray-50 capitalize">
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
            <select className="input" value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {Object.entries(STATUS_CONFIG).map(([s, cfg]) => (
                <option key={s} value={s} className="bg-gray-50">{cfg.label}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? 'Saving...' : table ? 'Update Table' : 'Add Table'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Tables() {
  const [tables,       setTables]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState('all');
  const [sectionFilter,setSectionFilter]= useState('all');
  const [showModal,    setShowModal]    = useState(false);
  const [editTable,    setEditTable]    = useState(null);
  const { socket } = useSocket() || {};

  const fetchTables = useCallback(async () => {
    try {
      const res = await api.get('/tables');
      setTables(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTables(); }, [fetchTables]);

  useEffect(() => {
    if (!socket) return;
    socket.on('tableUpdated',      fetchTables);
    socket.on('tableStatusChanged', fetchTables);
    return () => {
      socket.off('tableUpdated',      fetchTables);
      socket.off('tableStatusChanged', fetchTables);
    };
  }, [socket, fetchTables]);

  const handleSave = async (form) => {
    if (editTable) {
      await api.put(`/tables/${editTable._id}`, form);
    } else {
      await api.post('/tables', form);
    }
    fetchTables();
  };

  const handleStatusChange = async (id, status) => {
    await api.patch(`/tables/${id}/status`, { status });
    fetchTables();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this table?')) return;
    await api.delete(`/tables/${id}`);
    fetchTables();
  };

  const filtered = tables.filter((t) => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (sectionFilter !== 'all' && t.section !== sectionFilter) return false;
    return true;
  });

  const counts = Object.fromEntries(
    Object.keys(STATUS_CONFIG).map((s) => [s, tables.filter((t) => t.status === s).length])
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Tables</h1>
          <p className="text-gray-400 text-sm mt-0.5">{tables.length} tables total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchTables} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => { setEditTable(null); setShowModal(true); }} className="btn-primary">
            <Plus size={14} />Add Table
          </button>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex items-center gap-2 flex-wrap">
        {[{ key: 'all', label: `All (${tables.length})` },
          ...Object.entries(STATUS_CONFIG).map(([k, v]) => ({ key: k, label: `${v.label} (${counts[k]})` }))
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${
              filter === key
                ? 'bg-green-100 text-green-700 border-green-200'
                : 'text-gray-500 border-[#e5e7e0] hover:border-[#d1d5db]'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Section filter */}
      <div className="flex items-center gap-2">
        {SECTIONS.map((s) => (
          <button key={s} onClick={() => setSectionFilter(s)}
            className={`text-xs px-3 py-1 rounded-md transition-all capitalize ${
              sectionFilter === s ? 'bg-gray-100 text-slate-200' : 'text-gray-500 hover:text-gray-500'
            }`}>
            {s}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">No tables found</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filtered.map((table) => (
            <TableCard
              key={table._id}
              table={table}
              onStatusChange={handleStatusChange}
              onEdit={(t) => { setEditTable(t); setShowModal(true); }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showModal && (
        <TableModal
          table={editTable}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditTable(null); }}
        />
      )}
    </div>
  );
}
