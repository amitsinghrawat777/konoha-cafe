import { useEffect, useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, RefreshCw, LayoutList, CalendarRange } from 'lucide-react';

import ReservationList from '../components/reservations/ReservationList';
import ReservationCalendar from '../components/reservations/ReservationCalendar';
import ReservationSheet from '../components/reservations/ReservationSheet';

const STATUS_OPTIONS = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'];

const defaultForm = { 
  tableId: '', clientName: '', clientPhone: '', 
  partySize: 2, date: '', timeSlot: '', notes: '', 
  specialRequests: '', occasion: '', source: 'phone' 
};

export default function Reservations() {
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isSheetOpen, setIsSheetOpen] = useState(false);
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
    } catch { 
      toast.error('Failed to load reservations'); 
    } finally { 
      setLoading(false); 
    }
  };

  const openCreate = () => {
    setEditBooking(null);
    setForm({ ...defaultForm, date: new Date().toISOString().split('T')[0] });
    setIsSheetOpen(true);
  };

  const openEdit = (b) => {
    setEditBooking(b);
    setForm({
      tableId: b.tableId?._id || b.tableId || '',
      clientName: b.clientName, clientPhone: b.clientPhone,
      partySize: b.partySize,
      date: new Date(b.date).toISOString().split('T')[0],
      timeSlot: b.timeSlot, notes: b.notes, specialRequests: b.specialRequests,
      occasion: b.occasion, source: b.source, status: b.status,
    });
    setIsSheetOpen(true);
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
      setIsSheetOpen(false);
    } catch (err) { 
      toast.error(err.response?.data?.message || 'Failed to save'); 
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this reservation?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      setBookings(prev => prev.filter(b => b._id !== id));
      toast.success('Reservation deleted');
    } catch { 
      toast.error('Failed to delete'); 
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.put(`/bookings/${id}`, { status });
      setBookings(prev => prev.map(b => b._id === id ? res.data.data : b));
      toast.success('Status updated');
    } catch { 
      toast.error('Failed to update status'); 
    }
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header and Controller */}
      <Tabs defaultValue="list" className="w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Reservations</h1>
            <p className="text-xs text-gray-500 mt-0.5">{bookings.length} reservations found</p>
          </div>
          
          <div className="flex items-center gap-3 self-end sm:self-auto">
            <TabsList className="h-9 p-1 bg-gray-100/80 border border-gray-200/60 shadow-inner rounded-xl">
              <TabsTrigger value="list" className="text-xs font-semibold px-4 h-7 tracking-wide rounded-lg data-[state=active]:bg-white data-[state=active]:text-green-700 data-[state=active]:shadow-sm transition-all gap-1.5 flex"><LayoutList size={13}/>List</TabsTrigger>
              <TabsTrigger value="calendar" className="text-xs font-semibold px-4 h-7 tracking-wide rounded-lg data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm transition-all gap-1.5 flex"><CalendarRange size={13}/>Calendar</TabsTrigger>
            </TabsList>
            
            <div className="w-px h-6 bg-gray-200 mx-1 hidden sm:block"></div>

            <Button variant="outline" size="sm" onClick={fetchData} className="gap-1.5 h-9 text-xs border-gray-200 shadow-sm hover:bg-gray-50 text-gray-700 rounded-xl" disabled={loading}>
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            </Button>
            <Button size="sm" onClick={openCreate} className="gap-1.5 h-9 text-xs shadow-md rounded-xl bg-gray-900 hover:bg-gray-800 text-white transition-colors">
              <Plus size={14} /> New Booking
            </Button>
          </div>
        </div>

        <TabsContent value="list" className="mt-0 focus-visible:outline-none">
          <ReservationList 
            bookings={bookings}
            loading={loading}
            fetchData={fetchData}
            openCreate={openCreate}
            openEdit={openEdit}
            handleDelete={handleDelete}
            handleStatusChange={handleStatusChange}
            filterDate={filterDate}
            setFilterDate={setFilterDate}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            STATUS_OPTIONS={STATUS_OPTIONS}
          />
        </TabsContent>

        <TabsContent value="calendar" className="mt-0 focus-visible:outline-none">
          <ReservationCalendar 
            bookings={bookings}
            tables={tables}
            filterDate={filterDate}
            openEdit={openEdit}
          />
        </TabsContent>
      </Tabs>

      <ReservationSheet 
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        editBooking={editBooking}
        form={form}
        setForm={setForm}
        handleSubmit={handleSubmit}
        tables={tables}
        STATUS_OPTIONS={STATUS_OPTIONS}
      />
    </div>
  );
}
