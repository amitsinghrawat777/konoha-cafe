import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, Crown, MoreHorizontal, Plus, CalendarDays } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Badge } from '../components/ui/badge';

const STATUS_VARIANT = {
  confirmed:  'success',
  cancelled:  'destructive',
  pending:    'warning',
  completed:  'secondary',
  active:     'info',
  preparing:  'orange',
  served:     'secondary',
  paid:       'success',
  'in process': 'orange',
};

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
        <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!client) return null;

  const totalSpent = orders.reduce((s, o) => s + (o.total || 0), 0);

  return (
    <div className="animate-fade-in space-y-5">
      {/* Back */}
      <Link to="/clients"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-600 transition-colors font-medium">
        <ArrowLeft size={14} /> Back
      </Link>

      <div className="flex gap-5 items-start">
        {/* ── Left: Client card ── */}
        <div className="w-56 shrink-0 bg-white border border-[#e5e7e0] rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.05)] space-y-3">
          {/* Badges */}
          <div className="space-y-1.5">
            <div className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-green-300 bg-green-50 text-green-700 text-xs font-medium">
              📱 Registered in the app
            </div>
            {client.isVIP && (
              <div className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-700 text-xs font-medium">
                <Crown size={11} /> VIP Guest
              </div>
            )}
          </div>

          {/* Client # */}
          <p className="text-center text-xs text-gray-400">Client #{client._id?.slice(-3).toUpperCase()}</p>

          {/* Avatar */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-200 to-emerald-400 border-4 border-white shadow-md flex items-center justify-center">
              <span className="text-2xl font-extrabold text-white">{client.name?.[0]?.toUpperCase()}</span>
            </div>
          </div>

          {/* Name & contact */}
          <div className="text-center space-y-1">
            <h2 className="font-bold text-gray-900 text-base leading-tight">{client.name}</h2>
            <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
              <Phone size={10} className="text-gray-400" /> {client.phone}
            </p>
            {client.email && (
              <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                <Mail size={10} className="text-gray-400" /> {client.email}
              </p>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#f3f4f6]">
            <div className="text-center bg-gray-50 rounded-xl py-2">
              <p className="text-base font-bold text-gray-900">{client.totalVisits || 0}</p>
              <p className="text-[10px] text-gray-400">Visits</p>
            </div>
            <div className="text-center bg-gray-50 rounded-xl py-2">
              <p className="text-sm font-bold text-orange-500">₹{(client.totalSpent || totalSpent).toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-gray-400">Spent</p>
            </div>
          </div>

          {client.notes && (
            <p className="text-xs text-gray-400 bg-gray-50 rounded-xl p-2 italic">{client.notes}</p>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <a href={`tel:${client.phone}`}
              className="btn-primary flex-1 justify-center text-sm">
              <Phone size={13} /> Call
            </a>
            <button className="p-2 border border-[#e5e7e0] rounded-lg hover:bg-gray-50 text-gray-500 transition-colors">
              <MoreHorizontal size={15} />
            </button>
          </div>
        </div>

        {/* ── Right: Bookings + Orders ── */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* Stats row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border border-[#e5e7e0] rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center shrink-0">
                  <CalendarDays size={18} className="text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Total bookings</p>
                  <p className="text-2xl font-bold text-gray-900">{bookings.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white border border-[#e5e7e0] rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                  <span className="text-lg">🍜</span>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Total orders</p>
                  <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bookings */}
          <div className="bg-white border border-[#e5e7e0] rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5e7e0]">
              <h3 className="text-sm font-semibold text-gray-900">
                Bookings <span className="text-green-600">({bookings.length})</span>
              </h3>
              <div className="flex items-center gap-2">
                <select className="input text-xs py-1 px-2">
                  <option>All time</option>
                  <option>This month</option>
                </select>
                <select className="input text-xs py-1 px-2">
                  <option>All</option>
                  <option>Confirmed</option>
                  <option>Cancelled</option>
                </select>
                <button className="btn-primary text-xs py-1.5">
                  <Plus size={12} /> Create
                </button>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-400">No bookings yet</div>
            ) : (
              <div className="grid grid-cols-2 gap-3 p-4">
                {bookings.map(b => (
                  <div key={b._id}
                    className="border border-[#e5e7e0] rounded-xl px-4 py-3 space-y-2 hover:border-green-200 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                        Table {b.tableNumber}
                      </div>
                      <button className="p-1 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100">
                        <MoreHorizontal size={13} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">
                      Date and time:{' '}
                      <strong className="text-gray-800">
                        {new Date(b.date || b.bookingDate).toLocaleDateString('en-IN', {
                          day: '2-digit', month: '2-digit', year: 'numeric'
                        })}, {b.time}
                      </strong>
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant={STATUS_VARIANT[b.status?.toLowerCase()] || 'secondary'}
                        className="text-[10px]">
                        {b.status || 'Pending'}
                      </Badge>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        👥 {b.guestCount || b.guests || 2}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Orders */}
          <div className="bg-white border border-[#e5e7e0] rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5e7e0]">
              <h3 className="text-sm font-semibold text-gray-900">
                Orders <span className="text-green-600">({orders.length})</span>
              </h3>
              <div className="flex items-center gap-2">
                <select className="input text-xs py-1 px-2">
                  <option>All time</option>
                  <option>This month</option>
                </select>
                <select className="input text-xs py-1 px-2">
                  <option>All</option>
                  <option>Paid</option>
                  <option>In process</option>
                </select>
                <button className="btn-primary text-xs py-1.5">
                  <Plus size={12} /> Create
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-400">No orders yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#f3f4f6]">
                      {['No.', 'Time', 'Space', 'Table', 'Total', 'Status', ''].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o._id} className="border-b border-[#f8f8f8] hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-700">{o.orderNumber || o._id?.slice(-4)}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">1 floor</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-lg">
                            🪑 {o.tableNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                          ₹ {(o.total || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_VARIANT[o.status] || 'secondary'} className="text-[10px]">
                            {o.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors">
                            <MoreHorizontal size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
