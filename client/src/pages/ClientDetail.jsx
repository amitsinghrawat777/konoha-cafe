import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, Crown, MoreHorizontal, Plus, CalendarDays, ChevronDown, CheckCircle2, MapPin, ReceiptText, Clock, Users } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Badge } from '../components/ui/Badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const STATUS_VARIANT = {
  confirmed:  'success',
  cancelled:  'destructive',
  pending:    'warning',
  completed:  'success',
  active:     'info',
  preparing:  'orange',
  served:     'secondary',
  paid:       'success',
  'in process': 'orange',
};

function OrderRow({ o }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr className={cn("border-b border-[#f3f4f6] hover:bg-gray-50 transition-colors cursor-pointer group", expanded ? "bg-gray-50/50" : "")} onClick={() => setExpanded(!expanded)}>
        <td className="px-5 py-3.5">
          <p className="text-sm font-bold text-gray-900">{o.orderNumber || o._id?.slice(-4)}</p>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">{new Date(o.createdAt).toLocaleDateString()}</p>
        </td>
        <td className="px-5 py-3.5 align-middle">
          <div className="flex items-center gap-2">
            <Clock size={13} className="text-gray-400" />
            <span className="text-sm text-gray-700 font-medium">
              {new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </td>
        <td className="px-5 py-3.5 align-middle text-sm font-extrabold text-green-700">
          ₹{(o.total || 0).toLocaleString('en-IN')}
        </td>
        <td className="px-5 py-3.5 align-middle">
          <Badge variant={STATUS_VARIANT[o.status] || 'secondary'} className="text-[10px] uppercase font-bold px-2 py-0.5 shadow-sm">
            {o.status}
          </Badge>
        </td>
        <td className="px-5 py-3.5 text-right align-middle">
          <button className="p-1 text-gray-400 group-hover:bg-white group-hover:text-gray-700 rounded-lg shadow-sm border border-transparent group-hover:border-gray-200 transition-all">
            <ChevronDown size={16} className={cn("transition-transform duration-300", expanded && "rotate-180")} />
          </button>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={5} className="p-0 border-b border-[#e5e7e0]">
            <div className="bg-gray-50/80 px-5 pt-3 pb-5 border-t border-gray-100 shadow-inner">
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm max-w-2xl">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
                  <ReceiptText size={16} className="text-green-600" />
                  <h4 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider">Itemized Receipt</h4>
                </div>
                
                {o.items && o.items.length > 0 ? (
                  <div className="space-y-3">
                    {o.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-start text-sm group/item">
                        <div className="flex items-start gap-3">
                          <span className="font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded text-xs leading-none mt-0.5">{item.quantity}x</span>
                          <div>
                            <p className="font-semibold text-gray-900 group-hover/item:text-green-700 transition-colors">{item.name}</p>
                            {item.notes && <p className="text-xs text-gray-400 italic mt-0.5 flex gap-1"><span className="text-amber-500">Note:</span> {item.notes}</p>}
                          </div>
                        </div>
                        <span className="font-bold text-gray-700">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                    
                    <div className="mt-4 pt-4 border-t border-dashed border-gray-200 space-y-2">
                      <div className="flex justify-between text-[13px]">
                        <span className="text-gray-500 font-medium">Subtotal</span>
                        <span className="font-bold text-gray-700">₹{o.subtotal || o.total}</span>
                      </div>
                      <div className="flex justify-between text-[13px]">
                        <span className="text-gray-500 font-medium">Tax</span>
                        <span className="font-bold text-gray-700">₹{o.tax || 0}</span>
                      </div>
                      {o.discount > 0 && (
                        <div className="flex justify-between text-[13px] text-green-600">
                          <span className="font-medium">Discount</span>
                          <span className="font-bold">- ₹{o.discount}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-center text-base font-black text-gray-900 mt-2 pt-3 border-t border-gray-200/80">
                      <span>Total Paid</span>
                      <span className="text-green-600 text-lg">₹{(o.total || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="mt-2 text-right">
                       <span className="inline-block bg-gray-100 text-gray-500 text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded">Paid via {o.paymentMethod || 'Cash'}</span>
                    </div>
                  </div>
                ) : (
                   <p className="text-sm text-gray-400 text-center py-4">No specific items recorded for this order.</p>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client,  setClient]  = useState(null);
  const [bookings, setBookings] = useState([]);
  const [orders,   setOrders]  = useState([]);
  const [loading,  setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [cRes, bRes, oRes] = await Promise.all([
          api.get(`/clients/${id}`),
          api.get(`/bookings?clientId=${id}&limit=10`).catch(() => ({ data: { data: [] } })),
          api.get(`/orders?clientId=${id}&limit=10`).catch(() => ({ data: { data: [] } })),
        ]);
        setClient(cRes.data.data);
        setBookings(bRes.data.data || []);
        setOrders(oRes.data.data || []);
      } catch {
        toast.error('Failed to load client');
        navigate('/clients');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-[3px] border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!client) return null;

  const totalSpent = orders.reduce((s, o) => s + (o.total || 0), 0);

  return (
    <div className="animate-fade-in space-y-6 pb-10">
      {/* Back Header */}
      <div className="flex justify-between items-center">
        <Link to="/clients"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-700 hover:bg-green-50 px-3 py-1.5 rounded-lg transition-colors font-semibold">
          <ArrowLeft size={16} /> Back to Clients
        </Link>
        <div className="flex gap-2">
            <button className="px-3 py-1.5 border border-[#e5e7e0] rounded-lg text-sm font-semibold hover:bg-gray-50 text-gray-700 shadow-sm transition-colors flex items-center gap-2">
              <MoreHorizontal size={15} /> Options
            </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* ── Left: Client card ── */}
        <div className="w-full lg:w-72 shrink-0 bg-white border border-[#e5e7e0] rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* Header BG */}
          <div className={cn("h-24 w-full", client.isVIP ? "bg-gradient-to-r from-amber-400 to-yellow-500" : "bg-gradient-to-r from-green-500 to-emerald-600")} />
          
          <div className="px-5 pb-6">
            {/* Avatar overlapping header */}
            <div className="flex justify-between items-end -mt-10 mb-4">
              <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center shrink-0 overflow-hidden relative">
                <div className={cn("absolute inset-0 opacity-20", client.isVIP ? "bg-amber-400" : "bg-green-500")} />
                <span className={cn("text-3xl font-black relative z-10", client.isVIP ? "text-amber-600" : "text-green-700")}>{client.name?.[0]?.toUpperCase()}</span>
              </div>
              
              {client.isVIP && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-700 text-[10px] font-black uppercase tracking-wider mb-2">
                  <Crown size={12} strokeWidth={2.5} /> VIP
                </div>
              )}
            </div>

            {/* Name & contact */}
            <div className="space-y-1 mb-5">
              <h2 className="font-extrabold text-gray-900 text-xl leading-tight">{client.name}</h2>
              <p className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">User ID: #{client._id?.slice(-5)}</p>
            </div>

            <div className="space-y-2 mb-6">
              <a href={`tel:${client.phone}`} className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 hover:bg-green-50 hover:text-green-700 transition-colors group">
                <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 group-hover:text-green-600">
                  <Phone size={14} />
                </div>
                <span className="text-sm font-semibold text-gray-700 group-hover:text-green-700">{client.phone}</span>
              </a>
              {client.email && (
                <a href={`mailto:${client.email}`} className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 hover:bg-green-50 hover:text-green-700 transition-colors group">
                  <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 group-hover:text-green-600">
                    <Mail size={14} />
                  </div>
                  <span className="text-sm font-semibold text-gray-700 group-hover:text-green-700 truncate">{client.email}</span>
                </a>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="p-3 bg-white border border-[#e5e7e0] rounded-xl shadow-sm text-center">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Visits</p>
                <p className="text-xl font-black text-gray-900">{client.totalVisits || 0}</p>
              </div>
              <div className="p-3 bg-white border border-[#e5e7e0] rounded-xl shadow-sm text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-green-50/50" />
                <div className="relative z-10">
                  <p className="text-[11px] font-bold text-green-600/70 uppercase tracking-widest mb-1">LTV Spent</p>
                  <p className="text-xl font-black text-green-700">₹{(client.totalSpent || totalSpent).toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>

            {client.notes && (
              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3">
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1 flex items-center gap-1.5"><MapPin size={10} /> Internal Notes</p>
                <p className="text-[13px] text-gray-700 font-medium leading-relaxed italic">{client.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Bookings + Orders ── */}
        <div className="flex-1 space-y-5 min-w-0">
          {/* Orders Hub */}
          <div className="bg-white border border-[#e5e7e0] rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#e5e7e0] bg-gray-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center text-green-600 shadow-sm border border-green-200">
                  <ReceiptText size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">Order History</h3>
                  <p className="text-xs font-semibold text-gray-400 mt-0.5">{orders.length} orders recorded</p>
                </div>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="py-16 text-center text-gray-400 flex flex-col items-center">
                <ReceiptText size={32} className="text-gray-300 mb-3" />
                <span className="font-bold text-gray-800">No orders yet</span>
                <span className="text-sm mt-1">This guest hasn't placed any direct orders.</span>
              </div>
            ) : (
              <div className="overflow-x-auto min-h-[300px]">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/50">
                      {['Order ID', 'Time', 'Total', 'Status', 'Details'].map(h => (
                        <th key={h} className={cn("px-5 py-3 text-[11px] font-extrabold text-gray-500 uppercase tracking-wider", h === 'Details' ? 'text-right' : '')}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => <OrderRow key={o._id} o={o} />)}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Bookings */}
          <div className="bg-white border border-[#e5e7e0] rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#e5e7e0] bg-gray-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm border border-blue-200">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">Table Reservations</h3>
                  <p className="text-xs font-semibold text-gray-400 mt-0.5">{bookings.length} reservations recorded</p>
                </div>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="py-12 text-center text-gray-400 flex flex-col items-center">
                <CalendarDays size={32} className="text-gray-300 mb-3" />
                <span className="font-bold text-gray-800 text-sm">No reservations</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
                {bookings.map(b => (
                  <div key={b._id} className="bg-white border border-[#e5e7e0] rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500 rounded-l-2xl group-hover:w-2 transition-all" />
                    <div className="pl-3">
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant={STATUS_VARIANT[b.status?.toLowerCase()] || 'secondary'} className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5">
                          {b.status || 'Pending'}
                        </Badge>
                        <span className="text-xs font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">
                          Table {b.tableNumber}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-lg font-extrabold text-gray-900 border-b border-dashed border-gray-200 pb-2 mb-2 inline-block">
                          {new Date(b.date || b.bookingDate).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })} <span className="text-blue-600 mx-1">•</span> {b.time}
                        </p>
                        <p className="text-sm text-gray-500 font-semibold flex items-center gap-1.5 pt-1">
                          <Users size={14} className="text-gray-400" />
                          Party of {b.guestCount || b.guests || 2}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
