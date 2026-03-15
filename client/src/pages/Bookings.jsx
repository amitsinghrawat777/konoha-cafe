import { useEffect, useState, useMemo } from 'react';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import {
  Plus, CalendarDays, Clock, Users, Phone, Pencil, Trash2, RefreshCw,
  Search, Check, ChevronRight, MapPin, Sparkles, UserCheck, Ban,
  AlertTriangle, MoreHorizontal, ArrowRight, X, PartyPopper, Globe, Smartphone,
} from 'lucide-react';

/* ── Status config ── */
const STATUS_CONFIG = {
  pending:   { label: 'Pending',   color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', icon: Clock },
  confirmed: { label: 'Confirmed', color: '#3b82f6', bg: '#eff6ff', border: '#93c5fd', icon: Check },
  seated:    { label: 'Seated',    color: '#22c55e', bg: '#f0fdf4', border: '#86efac', icon: UserCheck },
  completed: { label: 'Completed', color: '#6b7280', bg: '#f9fafb', border: '#d1d5db', icon: Check },
  cancelled: { label: 'Cancelled', color: '#ef4444', bg: '#fef2f2', border: '#fca5a5', icon: Ban },
  'no-show': { label: 'No Show',   color: '#8b5cf6', bg: '#f5f3ff', border: '#c4b5fd', icon: AlertTriangle },
};

const STATUS_FLOW = {
  pending:   'confirmed',
  confirmed: 'seated',
  seated:    'completed',
};

const STATUS_OPTIONS = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'];

const SOURCE_ICONS = { phone: Phone, 'walk-in': Users, online: Globe, app: Smartphone };

const defaultForm = {
  tableId: '', clientName: '', clientPhone: '', partySize: 2,
  date: '', timeSlot: '', notes: '', specialRequests: '', occasion: '', source: 'phone',
};

/* ── Avatar ── */
function Avatar({ name = '?', size = 32 }) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const colors = ['bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700',
                  'bg-purple-100 text-purple-700', 'bg-rose-100 text-rose-700'];
  const c = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`rounded-full flex items-center justify-center font-bold shrink-0 ${c}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </div>
  );
}

/* ── Stat Card ── */
function StatCard({ icon: Icon, label, value, color, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
        active ? 'border-gray-300 bg-white shadow-sm' : 'border-[#e5e7e0] bg-white/60 hover:bg-white hover:border-gray-200'
      }`}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: color + '18' }}>
        <Icon size={16} style={{ color }} />
      </div>
      <div>
        <p className="text-lg font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">{label}</p>
      </div>
    </button>
  );
}

/* ── Booking Card ── */
function BookingCard({ booking: b, onEdit, onDelete, onStatusChange }) {
  const st = STATUS_CONFIG[b.status] || STATUS_CONFIG.pending;
  const StIcon = st.icon;
  const next = STATUS_FLOW[b.status];
  const nextCfg = next ? STATUS_CONFIG[next] : null;
  const [menuOpen, setMenuOpen] = useState(false);
  const SrcIcon = SOURCE_ICONS[b.source] || Phone;
  const timeStr = b.timeSlot || '--:--';

  return (
    <div className="bg-white border border-[#e5e7e0] rounded-xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.07)] transition-all group">
      {/* Top: time + status + menu */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: st.color }}>
            <StIcon size={12} />
            {st.label}
          </div>
          <span className="w-1 h-1 rounded-full bg-gray-200" />
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock size={10} /> {timeStr}
          </span>
        </div>
        <div className="relative">
          <button onClick={() => setMenuOpen(v => !v)}
            className="p-1 rounded-md hover:bg-gray-100 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7e0] rounded-xl shadow-lg z-20 py-1 w-40">
                {STATUS_OPTIONS.filter(s => s !== b.status).map(s => (
                  <button key={s} onClick={() => { onStatusChange(b._id, s); setMenuOpen(false); }}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 text-gray-600 capitalize flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_CONFIG[s]?.color }} />
                    {STATUS_CONFIG[s]?.label || s}
                  </button>
                ))}
                <div className="border-t border-[#e5e7e0] my-1" />
                <button onClick={() => { onEdit(b); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 text-gray-600 flex items-center gap-2">
                  <Pencil size={11} /> Edit
                </button>
                <button onClick={() => { onDelete(b._id); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-red-50 text-red-500 flex items-center gap-2">
                  <Trash2 size={11} /> Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Client info */}
      <div className="flex items-center gap-2.5 mb-3">
        <Avatar name={b.clientName} size={34} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{b.clientName}</p>
          <p className="text-[11px] text-gray-400 flex items-center gap-1 truncate">
            <Phone size={9} /> {b.clientPhone}
          </p>
        </div>
      </div>

      {/* Details row */}
      <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-3 flex-wrap">
        <span className="flex items-center gap-1">
          <Users size={11} className="text-gray-400" />
          <strong className="text-gray-700">{b.partySize}</strong> guests
        </span>
        {b.tableId && (
          <span className="flex items-center gap-1">
            <MapPin size={11} className="text-gray-400" />
            Table <strong className="text-gray-700">{b.tableId.number || b.tableId}</strong>
          </span>
        )}
        <span className="flex items-center gap-1">
          <SrcIcon size={11} className="text-gray-400" />
          <span className="capitalize">{b.source}</span>
        </span>
        {b.occasion && (
          <span className="flex items-center gap-1 text-purple-500">
            <PartyPopper size={11} />
            {b.occasion}
          </span>
        )}
      </div>

      {/* Notes */}
      {(b.notes || b.specialRequests) && (
        <p className="text-[11px] text-gray-400 italic bg-gray-50 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-2">
          "{b.notes || b.specialRequests}"
        </p>
      )}

      {/* Footer: quick action */}
      {next && (
        <button onClick={() => onStatusChange(b._id, next)}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-semibold border transition-colors hover:opacity-80 active:scale-[0.98]"
          style={{ color: nextCfg.color, borderColor: nextCfg.border, backgroundColor: nextCfg.bg }}>
          <ArrowRight size={11} />
          Mark as {nextCfg.label}
        </button>
      )}
    </div>
  );
}

/* ═══════════════ MAIN COMPONENT ═══════════════ */
export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editBooking, setEditBooking] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState('timeline'); // 'timeline' | 'list'
  const { socket } = useSocket() || {};

  useEffect(() => { fetchData(); }, [filterDate, filterStatus]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchData();
    socket.on('bookingCreated', refresh);
    socket.on('bookingUpdated', refresh);
    return () => { socket.off('bookingCreated', refresh); socket.off('bookingUpdated', refresh); };
  }, [socket]);

  const fetchData = async () => {
    try {
      const params = {};
      if (filterDate) params.date = filterDate;
      if (filterStatus) params.status = filterStatus;
      const [bookRes, tableRes] = await Promise.all([
        api.get('/bookings', { params }),
        api.get('/tables'),
      ]);
      setBookings(bookRes.data.data);
      setTables(tableRes.data.data);
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  /* ── Stats ── */
  const stats = useMemo(() => {
    const s = { total: bookings.length, upcoming: 0, seated: 0, completed: 0, cancelled: 0 };
    bookings.forEach(b => {
      if (b.status === 'pending' || b.status === 'confirmed') s.upcoming++;
      else if (b.status === 'seated') s.seated++;
      else if (b.status === 'completed') s.completed++;
      else if (b.status === 'cancelled' || b.status === 'no-show') s.cancelled++;
    });
    return s;
  }, [bookings]);

  /* ── Filtered + searched ── */
  const displayed = useMemo(() => {
    let list = bookings;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        b.clientName?.toLowerCase().includes(q) ||
        b.clientPhone?.includes(q) ||
        String(b.tableId?.number).includes(q)
      );
    }
    return list.sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || ''));
  }, [bookings, search]);

  /* ── Timeline groups ── */
  const timelineGroups = useMemo(() => {
    const groups = {};
    displayed.forEach(b => {
      const slot = b.timeSlot ? b.timeSlot.slice(0, 2) + ':00' : 'Unscheduled';
      if (!groups[slot]) groups[slot] = [];
      groups[slot].push(b);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [displayed]);

  /* ── CRUD ── */
  const openCreate = () => {
    setEditBooking(null);
    setForm({ ...defaultForm, date: filterDate || new Date().toISOString().split('T')[0] });
    setIsModalOpen(true);
  };

  const openEdit = (b) => {
    setEditBooking(b);
    setForm({
      tableId: b.tableId?._id || b.tableId,
      clientName: b.clientName, clientPhone: b.clientPhone,
      partySize: b.partySize,
      date: new Date(b.date).toISOString().split('T')[0],
      timeSlot: b.timeSlot, notes: b.notes || '', specialRequests: b.specialRequests || '',
      occasion: b.occasion || '', source: b.source || 'phone', status: b.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editBooking) {
        const res = await api.put(`/bookings/${editBooking._id}`, form);
        setBookings(prev => prev.map(b => b._id === editBooking._id ? res.data.data : b));
        toast.success('Booking updated');
      } else {
        const res = await api.post('/bookings', form);
        setBookings(prev => [res.data.data, ...prev]);
        toast.success('Booking created');
      }
      setIsModalOpen(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this booking?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      setBookings(prev => prev.filter(b => b._id !== id));
      toast.success('Booking deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.put(`/bookings/${id}`, { status });
      setBookings(prev => prev.map(b => b._id === id ? res.data.data : b));
      toast.success(`Status → ${STATUS_CONFIG[status]?.label || status}`);
    } catch { toast.error('Failed to update status'); }
  };

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const dateLabel = filterDate
    ? new Date(filterDate + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : 'All dates';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ═══ Header ═══ */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Bookings</h1>
          <p className="text-xs text-gray-400 mt-0.5">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchData} className="p-2 border border-[#e5e7e0] rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
            <RefreshCw size={14} />
          </button>
          <button onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm">
            <Plus size={14} /> New Booking
          </button>
        </div>
      </div>

      {/* ═══ Stat cards ═══ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={CalendarDays} label="Total" value={stats.total} color="#3b82f6"
          active={!filterStatus} onClick={() => setFilterStatus('')} />
        <StatCard icon={Clock} label="Upcoming" value={stats.upcoming} color="#f59e0b"
          active={filterStatus === 'pending' || filterStatus === 'confirmed'}
          onClick={() => setFilterStatus(filterStatus === 'confirmed' ? '' : 'confirmed')} />
        <StatCard icon={UserCheck} label="Seated" value={stats.seated} color="#22c55e"
          active={filterStatus === 'seated'} onClick={() => setFilterStatus(filterStatus === 'seated' ? '' : 'seated')} />
        <StatCard icon={Check} label="Completed" value={stats.completed} color="#6b7280"
          active={filterStatus === 'completed'} onClick={() => setFilterStatus(filterStatus === 'completed' ? '' : 'completed')} />
      </div>

      {/* ═══ Filters bar ═══ */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
            placeholder="Search by name, phone, table..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
          className="text-xs bg-white border border-[#e5e7e0] rounded-lg px-3 py-2 text-gray-600 outline-none focus:border-green-400 transition-colors" />

        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="text-xs bg-white border border-[#e5e7e0] rounded-lg px-3 py-2 text-gray-600 outline-none focus:border-green-400 transition-colors">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s} className="capitalize">{STATUS_CONFIG[s]?.label || s}</option>)}
        </select>

        <div className="ml-auto flex items-center gap-0.5 p-0.5 bg-gray-100 rounded-lg">
          {[['timeline', 'Timeline'], ['list', 'List']].map(([k, l]) => (
            <button key={k} onClick={() => setView(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                view === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}>{l}</button>
          ))}
        </div>
      </div>

      {/* ═══ Content ═══ */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : displayed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <CalendarDays size={24} className="text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-700">No bookings found</p>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            {search ? 'Try adjusting your search or filters' : 'Create a new booking to get started'}
          </p>
          {!search && (
            <button onClick={openCreate}
              className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-colors">
              <Plus size={13} /> New Booking
            </button>
          )}
        </div>
      ) : view === 'timeline' ? (
        /* ── Timeline view ── */
        <div className="space-y-6">
          {timelineGroups.map(([hour, items]) => (
            <div key={hour}>
              {/* Time slot header */}
              <div className="flex items-center gap-3 mb-3">
                <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 rounded-lg">
                  <Clock size={12} className="text-gray-500" />
                  <span className="text-xs font-bold text-gray-700">{hour}</span>
                </div>
                <div className="h-px flex-1 bg-[#e5e7e0]" />
                <span className="text-[10px] font-semibold text-gray-400">
                  {items.length} booking{items.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pl-2">
                {items.map(b => (
                  <BookingCard key={b._id} booking={b}
                    onEdit={openEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ── List view ── */
        <div className="bg-white border border-[#e5e7e0] rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e5e7e0] bg-gray-50/80">
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Guest</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Time</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Table</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Party</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Source</th>
                <th className="px-4 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f4f6]">
              {displayed.map(b => {
                const st = STATUS_CONFIG[b.status] || STATUS_CONFIG.pending;
                const SrcIcon = SOURCE_ICONS[b.source] || Phone;
                return (
                  <tr key={b._id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={b.clientName} size={30} />
                        <div>
                          <p className="text-xs font-semibold text-gray-900">{b.clientName}</p>
                          <p className="text-[10px] text-gray-400">{b.clientPhone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-700 font-medium">{b.timeSlot || '--:--'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600">
                        {b.tableId?.number ? `T${b.tableId.number}` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Users size={11} className="text-gray-400" /> {b.partySize}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ color: st.color, backgroundColor: st.bg, border: `1px solid ${st.border}` }}>
                        <st.icon size={9} /> {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] text-gray-400 flex items-center gap-1 capitalize">
                        <SrcIcon size={11} /> {b.source}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                        {STATUS_FLOW[b.status] && (
                          <button onClick={() => handleStatusChange(b._id, STATUS_FLOW[b.status])}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title={`→ ${STATUS_CONFIG[STATUS_FLOW[b.status]]?.label}`}>
                            <ChevronRight size={13} />
                          </button>
                        )}
                        <button onClick={() => openEdit(b)}
                          className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                          <Pencil size={12} />
                        </button>
                        <button onClick={() => handleDelete(b._id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ═══ Modal ═══ */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editBooking ? 'Edit Booking' : 'New Booking'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Guest info section */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Guest Information</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  placeholder="Guest name" value={form.clientName} onChange={e => f(e.target.value, 'clientName')} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  placeholder="+91 ..." value={form.clientPhone} onChange={e => f(e.target.value, 'clientPhone')} required />
              </div>
            </div>
          </div>

          {/* Reservation details */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Reservation Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Table</label>
                <select className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  value={form.tableId} onChange={e => f(e.target.value, 'tableId')} required>
                  <option value="">Select table</option>
                  {tables.map(t => (
                    <option key={t._id} value={t._id}>Table {t.number} · {t.capacity}p · {t.section}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Party Size</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  type="number" min={1} value={form.partySize} onChange={e => f(+e.target.value, 'partySize')} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  type="date" value={form.date} onChange={e => f(e.target.value, 'date')} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Time</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  type="time" value={form.timeSlot} onChange={e => f(e.target.value, 'timeSlot')} required />
              </div>
            </div>
          </div>

          {/* Additional details */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Additional</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Occasion</label>
                <input className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  placeholder="Birthday, Anniversary..." value={form.occasion} onChange={e => f(e.target.value, 'occasion')} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Source</label>
                <select className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors"
                  value={form.source} onChange={e => f(e.target.value, 'source')}>
                  <option value="phone">Phone</option>
                  <option value="walk-in">Walk-in</option>
                  <option value="online">Online</option>
                  <option value="app">App</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                <textarea className="w-full px-3 py-2 text-sm bg-white border border-[#e5e7e0] rounded-lg outline-none focus:border-green-400 transition-colors resize-none"
                  rows={2} placeholder="Special requests, dietary needs..."
                  value={form.notes} onChange={e => f(e.target.value, 'notes')} />
              </div>
            </div>
          </div>

          {/* Edit: status */}
          {editBooking && (
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Status</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map(s => {
                  const cfg = STATUS_CONFIG[s];
                  const active = form.status === s;
                  return (
                    <button key={s} type="button" onClick={() => f(s, 'status')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                      style={{
                        color: active ? '#fff' : cfg.color,
                        backgroundColor: active ? cfg.color : cfg.bg,
                        borderColor: cfg.border,
                      }}>
                      <cfg.icon size={11} />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t border-[#e5e7e0]">
            <button type="button" onClick={() => setIsModalOpen(false)}
              className="flex-1 py-2.5 text-xs font-semibold text-gray-600 bg-gray-50 border border-[#e5e7e0] rounded-lg hover:bg-gray-100 transition-colors">
              Cancel
            </button>
            <button type="submit"
              className="flex-1 py-2.5 text-xs font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors shadow-sm">
              {editBooking ? 'Update Booking' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
