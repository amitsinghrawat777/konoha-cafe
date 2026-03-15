import { useEffect, useState } from 'react';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Badge } from '../components/ui/badge';
import toast from 'react-hot-toast';
import { Plus, CalendarDays, Clock, Users, Phone, Pencil, Trash2, RefreshCw } from 'lucide-react';

const STATUS_OPTIONS = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'];
const defaultForm = { tableId: '', clientName: '', clientPhone: '', partySize: 2, date: '', timeSlot: '', notes: '', specialRequests: '', occasion: '', source: 'phone' };

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editBooking, setEditBooking] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => { fetchData(); }, [filterDate, filterStatus]);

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

  const openCreate = () => {
    setEditBooking(null);
    setForm({ ...defaultForm, date: new Date().toISOString().split('T')[0] });
    setIsModalOpen(true);
  };

  const openEdit = (b) => {
    setEditBooking(b);
    setForm({
      tableId: b.tableId?._id || b.tableId,
      clientName: b.clientName, clientPhone: b.clientPhone,
      partySize: b.partySize,
      date: new Date(b.date).toISOString().split('T')[0],
      timeSlot: b.timeSlot, notes: b.notes, specialRequests: b.specialRequests,
      occasion: b.occasion, source: b.source, status: b.status,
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
    } catch { toast.error('Failed to update status'); }
  };

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-gray-900 font-bold text-lg">Bookings</h2>
          <p className="text-brand-muted text-sm">{bookings.length} bookings found</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input type="date" className="input w-auto" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
          <select className="input w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={fetchData} className="btn-secondary"><RefreshCw size={14} /></button>
          <button onClick={openCreate} className="btn-primary"><Plus size={14} /> New Booking</button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : bookings.length === 0 ? (
        <div className="card text-center py-12">
          <CalendarDays size={32} className="text-brand-muted mx-auto mb-3" />
          <p className="text-gray-700 font-medium">No bookings found</p>
          <p className="text-brand-muted text-sm mt-1">Create a new booking to get started</p>
        </div>
      ) : (
        <div className="space-y-2">
          {bookings.map(b => (
            <div key={b._id} className="card flex items-start gap-4 hover:border-green-200 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-gray-900 font-semibold text-sm">{b.clientName}</p>
                  <Badge label={b.status} variant={b.status === 'confirmed' ? 'booked' : b.status === 'seated' || b.status === 'completed' ? 'free' : b.status === 'cancelled' || b.status === 'no-show' ? 'cancelled' : 'pending'} />
                  {b.tableId && <Badge label={`Table ${b.tableId.number}`} variant="default" dot={false} />}
                </div>
                <div className="flex items-center gap-4 mt-1.5 text-brand-muted text-xs flex-wrap">
                  <span className="flex items-center gap-1"><Phone size={11} />{b.clientPhone}</span>
                  <span className="flex items-center gap-1"><CalendarDays size={11} />{new Date(b.date).toLocaleDateString('en-IN')}</span>
                  <span className="flex items-center gap-1"><Clock size={11} />{b.timeSlot}</span>
                  <span className="flex items-center gap-1"><Users size={11} />{b.partySize} guests</span>
                </div>
                {b.notes && <p className="text-brand-muted text-xs mt-1 italic">"{b.notes}"</p>}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <select value={b.status} onChange={e => handleStatusChange(b._id, e.target.value)} className="input w-auto text-xs py-1">
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={() => openEdit(b)} className="p-1.5 text-brand-muted hover:text-gray-900 hover:bg-brand-surface rounded-lg"><Pencil size={13} /></button>
                <button onClick={() => handleDelete(b._id)} className="p-1.5 text-brand-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editBooking ? 'Edit Booking' : 'New Booking'} size="lg">
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <div><label className="label">Client Name</label><input className="input" value={form.clientName} onChange={e => f(e.target.value, 'clientName')} required /></div>
          <div><label className="label">Phone</label><input className="input" value={form.clientPhone} onChange={e => f(e.target.value, 'clientPhone')} required /></div>
          <div>
            <label className="label">Table</label>
            <select className="input" value={form.tableId} onChange={e => f(e.target.value, 'tableId')} required>
              <option value="">Select Table</option>
              {tables.map(t => <option key={t._id} value={t._id}>Table {t.number} ({t.capacity}p)</option>)}
            </select>
          </div>
          <div><label className="label">Party Size</label><input className="input" type="number" min={1} value={form.partySize} onChange={e => f(+e.target.value, 'partySize')} required /></div>
          <div><label className="label">Date</label><input className="input" type="date" value={form.date} onChange={e => f(e.target.value, 'date')} required /></div>
          <div><label className="label">Time Slot</label><input className="input" type="time" value={form.timeSlot} onChange={e => f(e.target.value, 'timeSlot')} required /></div>
          <div><label className="label">Occasion</label><input className="input" placeholder="Birthday, Anniversary..." value={form.occasion} onChange={e => f(e.target.value, 'occasion')} /></div>
          <div>
            <label className="label">Source</label>
            <select className="input" value={form.source} onChange={e => f(e.target.value, 'source')}>
              <option value="phone">Phone</option><option value="walk-in">Walk-in</option>
              <option value="online">Online</option><option value="app">App</option>
            </select>
          </div>
          <div className="col-span-2"><label className="label">Notes</label><textarea className="input resize-none" rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} /></div>
          {editBooking && (
            <div className="col-span-2">
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => f(e.target.value, 'status')}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          <div className="col-span-2 flex gap-2 pt-1">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">{editBooking ? 'Update' : 'Create'} Booking</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
