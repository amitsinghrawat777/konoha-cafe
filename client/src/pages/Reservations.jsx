import { useEffect, useState } from 'react';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import {
  Plus, CalendarDays, Clock, Users, Phone, Pencil, Trash2, RefreshCw,
  CalendarRange, CheckCircle2, XCircle, UserCheck,
} from 'lucide-react';

const STATUS_OPTIONS = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'];

const STATUS_BADGE = {
  pending:   'warning',
  confirmed: 'info',
  seated:    'purple',
  completed: 'success',
  cancelled: 'destructive',
  'no-show': 'muted',
};

const defaultForm = { tableId: '', clientName: '', clientPhone: '', partySize: 2, date: '', timeSlot: '', notes: '', specialRequests: '', occasion: '', source: 'phone' };

export default function Reservations() {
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
    setLoading(true);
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
    } catch { toast.error('Failed to load reservations'); }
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
        toast.success('Reservation updated');
      } else {
        const res = await api.post('/bookings', form);
        setBookings(prev => [res.data.data, ...prev]);
        toast.success('Reservation created');
      }
      setIsModalOpen(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this reservation?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      setBookings(prev => prev.filter(b => b._id !== id));
      toast.success('Reservation deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.put(`/bookings/${id}`, { status });
      setBookings(prev => prev.map(b => b._id === id ? res.data.data : b));
      toast.success('Status updated');
    } catch { toast.error('Failed to update status'); }
  };

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const pendingCount   = bookings.filter(b => b.status === 'pending').length;
  const confirmedCount = bookings.filter(b => b.status === 'confirmed').length;
  const seatedCount    = bookings.filter(b => b.status === 'seated').length;
  const completedCount = bookings.filter(b => b.status === 'completed').length;

  return (
    <div className="space-y-4 animate-slide-up">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Reservations</h1>
          <p className="text-[11px] text-gray-400 mt-0.5">{bookings.length} reservations found</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} className="gap-1.5 h-8 text-xs">
            <RefreshCw size={11} /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate} className="gap-1.5 h-8 text-xs">
            <Plus size={12} /> New Reservation
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Pending', value: pendingCount, icon: Clock, bg: 'bg-yellow-100', color: 'text-yellow-600' },
          { label: 'Confirmed', value: confirmedCount, icon: CheckCircle2, bg: 'bg-blue-100', color: 'text-blue-500' },
          { label: 'Seated', value: seatedCount, icon: UserCheck, bg: 'bg-purple-100', color: 'text-purple-500' },
          { label: 'Completed', value: completedCount, icon: CalendarRange, bg: 'bg-green-100', color: 'text-green-600' },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <Card key={label} className="hover:border-[#d1d5db] transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-gray-400">{label}</span>
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', bg)}>
                  <Icon size={14} className={color} />
                </div>
              </div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-1.5 flex-wrap">
          <button onClick={() => setFilterStatus('')}
            className={cn(
              'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all',
              !filterStatus ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
            )}>
            All
          </button>
          {STATUS_OPTIONS.map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={cn(
                'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all capitalize',
                filterStatus === s ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
              )}>
              {s}
            </button>
          ))}
        </div>
        <Input type="date" className="w-auto h-8 text-xs" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium text-sm">No reservations found</p>
            <p className="text-gray-400 text-xs mt-1">Create a new reservation to get started</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Party</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(b => (
                <TableRow key={b._id}>
                  <TableCell>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{b.clientName}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5"><Phone size={9} />{b.clientPhone}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="text-xs text-gray-700 flex items-center gap-1">
                        <CalendarDays size={10} className="text-gray-400" />
                        {new Date(b.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </p>
                      <p className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={10} />{b.timeSlot}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {b.tableId ? (
                      <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-lg">
                        T-{String(b.tableId.number ?? '?').padStart(2, '0')}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-gray-700 flex items-center gap-1"><Users size={11} />{b.partySize}</span>
                  </TableCell>
                  <TableCell>
                    <select
                      value={b.status}
                      onChange={e => handleStatusChange(b._id, e.target.value)}
                      className="text-[11px] font-medium rounded-lg border border-[#e5e7e0] bg-white px-2 py-1 text-gray-700 focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors capitalize cursor-pointer"
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] capitalize">{b.source || 'phone'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(b)}>
                        <Pencil size={13} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => handleDelete(b._id)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editBooking ? 'Edit Reservation' : 'New Reservation'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Client Name</label>
              <Input value={form.clientName} onChange={e => f(e.target.value, 'clientName')} required placeholder="Guest name" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone</label>
              <Input value={form.clientPhone} onChange={e => f(e.target.value, 'clientPhone')} required placeholder="9876543210" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Table</label>
              <select
                className="flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors"
                value={form.tableId} onChange={e => f(e.target.value, 'tableId')} required>
                <option value="">Select Table</option>
                {tables.map(t => <option key={t._id} value={t._id}>Table {t.number} ({t.capacity}p)</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Party Size</label>
              <Input type="number" min={1} value={form.partySize} onChange={e => f(+e.target.value, 'partySize')} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Date</label>
              <Input type="date" value={form.date} onChange={e => f(e.target.value, 'date')} required />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Time</label>
              <Input type="time" value={form.timeSlot} onChange={e => f(e.target.value, 'timeSlot')} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Occasion</label>
              <Input value={form.occasion} onChange={e => f(e.target.value, 'occasion')} placeholder="Birthday, Anniversary..." />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Source</label>
              <select
                className="flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors"
                value={form.source} onChange={e => f(e.target.value, 'source')}>
                <option value="phone">Phone</option>
                <option value="walk-in">Walk-in</option>
                <option value="online">Online</option>
                <option value="app">App</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Notes</label>
            <textarea
              className="flex w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none"
              rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Special requests or notes..." />
          </div>

          {editBooking && (
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Status</label>
              <select
                className="flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors capitalize"
                value={form.status} onChange={e => f(e.target.value, 'status')}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          <Separator />
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1">{editBooking ? 'Update' : 'Create'} Reservation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
