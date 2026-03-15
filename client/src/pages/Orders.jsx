import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, Search, Clock, X, Check } from 'lucide-react';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

const STATUS_FLOW = {
  active:           'preparing',
  preparing:        'served',
  served:           'bill-requested',
  'bill-requested': 'completed',
};

const STATUS_BADGE_MAP = {
  active:           'badge-pending',
  preparing:        'badge-preparing',
  served:           'badge-served',
  'bill-requested': 'badge-ready',
  completed:        'badge-completed',
  cancelled:        'badge-cancelled',
};

const STATUS_LABELS = {
  active:           'Active',
  preparing:        'Preparing',
  served:           'Served',
  'bill-requested': 'Bill Req.',
  completed:        'Completed',
  cancelled:        'Cancelled',
};

const ACTIVE_STATUSES = ['active', 'preparing', 'served', 'bill-requested'];

function OrderCard({ order, onStatusUpdate }) {
  const nextStatus = STATUS_FLOW[order.status];
  const elapsed    = Math.floor((Date.now() - new Date(order.createdAt)) / 60000);
  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <span className="font-mono text-[10px] text-gray-500">{order.orderNumber}</span>
          <h3 className="text-gray-900 font-bold text-base mt-0.5">Table {order.tableNumber}</h3>
          {order.notes && <p className="text-xs text-gray-400 mt-0.5 italic">{order.notes}</p>}
        </div>
        <div className="text-right">
          <span className={`${STATUS_BADGE_MAP[order.status] || 'badge'} capitalize`}>
            {STATUS_LABELS[order.status] || order.status}
          </span>
          <div className="flex items-center gap-1 mt-1.5 justify-end text-xs text-gray-500">
            <Clock size={10} />{elapsed}m
          </div>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-[#e5e7e0] pt-3">
        {order.items?.map((item, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-gray-700">
              <span className="text-orange-400 font-semibold">{item.quantity}×</span> {item.name}
            </span>
            <span className="text-gray-400">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#e5e7e0]">
        <div>
          <p className="text-[10px] text-gray-500">incl. 5% GST</p>
          <p className="text-gray-900 font-bold">₹{(order.total ?? 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="flex gap-2">
          {order.status !== 'completed' && order.status !== 'cancelled' && (
            <button onClick={() => onStatusUpdate(order._id, 'cancelled')}
              className="text-xs px-2.5 py-1.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors">
              Cancel
            </button>
          )}
          {nextStatus && (
            <button onClick={() => onStatusUpdate(order._id, nextStatus)} className="btn-primary text-xs py-1.5">
              <Check size={12} />{STATUS_LABELS[nextStatus]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NewOrderModal({ onSave, onClose }) {
  const [tables,    setTables]    = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [form, setForm] = useState({ tableId: '', tableNumber: 0, items: [], notes: '' });
  const [saving,    setSaving]    = useState(false);
  const [search,    setSearch]    = useState('');

  useEffect(() => {
    Promise.all([api.get('/tables'), api.get('/menu?isAvailable=true')]).then(([t, m]) => {
      setTables(t.data.data.filter((tbl) => tbl.status === 'free'));
      setMenuItems(m.data.data);
    });
  }, []);

  const addItem = (item) => {
    setForm((prev) => {
      const existing = prev.items.find((i) => i.menuItemId === item._id);
      if (existing) {
        return { ...prev, items: prev.items.map((i) => i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i) };
      }
      return { ...prev, items: [...prev.items, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1, notes: '' }] };
    });
  };

  const removeItem  = (id) => setForm((prev) => ({ ...prev, items: prev.items.filter((i) => i.menuItemId !== id) }));
  const updateQty   = (id, qty) => {
    if (qty < 1) { removeItem(id); return; }
    setForm((prev) => ({ ...prev, items: prev.items.map((i) => i.menuItemId === id ? { ...i, quantity: qty } : i) }));
  };

  const subtotal = form.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax      = Math.round(subtotal * 0.05 * 100) / 100;
  const total    = subtotal + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.tableId)      { alert('Select a table first'); return; }
    if (!form.items.length) { alert('Add at least one item'); return; }
    setSaving(true);
    try { await onSave(form); onClose(); }
    catch (err) { alert(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const filtered   = menuItems.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()) || m.category.includes(search.toLowerCase()));
  const categories = [...new Set(filtered.map((m) => m.category))];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-3xl max-h-[90vh] flex flex-col animate-slide-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e5e7e0]">
          <h2 className="text-base font-semibold text-white">New Order</h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={16} /></button>
        </div>
        <div className="flex flex-1 overflow-hidden">
          {/* Menu list */}
          <div className="flex-1 flex flex-col border-r border-[#e5e7e0] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#e5e7e0]">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input pl-8" placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-3 space-y-4">
              {categories.map((cat) => (
                <div key={cat}>
                  <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2 capitalize">{cat}</p>
                  <div className="space-y-0.5">
                    {filtered.filter((m) => m.category === cat).map((item) => (
                      <button key={item._id} onClick={() => addItem(item)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left group">
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.isVeg ? 'bg-green-400' : 'bg-red-400'}`} />
                          <span className="text-sm text-gray-700 group-hover:text-gray-900">{item.name}</span>
                          {item.spiceLevel > 0 && <span className="text-[10px]">{'🌶'.repeat(item.spiceLevel)}</span>}
                        </div>
                        <span className="text-sm font-semibold text-orange-400 shrink-0">₹{item.price}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right panel */}
          <div className="w-64 flex flex-col">
            <div className="px-4 py-3 border-b border-[#e5e7e0]">
              <p className="text-xs font-medium text-gray-500 mb-2">Free Tables</p>
              {tables.length === 0 ? (
                <p className="text-xs text-gray-500">No free tables</p>
              ) : (
                <div className="grid grid-cols-4 gap-1 max-h-24 overflow-y-auto">
                  {tables.map((t) => (
                    <button key={t._id} onClick={() => setForm((p) => ({ ...p, tableId: t._id, tableNumber: t.number ?? t.tableNumber }))}
                      className={`text-xs py-1.5 rounded-md border transition-all ${
                        form.tableId === t._id ? 'bg-green-100 border-green-200 text-green-700' : 'border-[#e5e7e0] text-gray-400 hover:border-gray-400'
                      }`}>
                      T{t.number ?? t.tableNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="px-4 py-2 border-b border-[#e5e7e0]">
              <input className="input text-xs" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
              {form.items.length === 0 ? (
                <p className="text-xs text-gray-500 text-center mt-6">Tap items to add →</p>
              ) : (
                form.items.map((item) => (
                  <div key={item.menuItemId} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-700 truncate">{item.name}</p>
                      <p className="text-xs text-gray-400">₹{item.price}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.menuItemId, item.quantity - 1)} className="w-5 h-5 bg-gray-100 rounded text-gray-500 hover:text-gray-900 text-xs flex items-center justify-center">−</button>
                      <span className="text-xs text-white w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.menuItemId, item.quantity + 1)} className="w-5 h-5 bg-gray-100 rounded text-gray-500 hover:text-gray-900 text-xs flex items-center justify-center">+</button>
                    </div>
                    <button onClick={() => removeItem(item.menuItemId)} className="text-red-400"><X size={11} /></button>
                  </div>
                ))
              )}
            </div>
            <div className="px-4 py-3 border-t border-[#e5e7e0] space-y-1">
              <div className="flex justify-between text-xs text-gray-400"><span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span></div>
              <div className="flex justify-between text-xs text-gray-400"><span>GST (5%)</span><span>₹{tax.toFixed(0)}</span></div>
              <div className="flex justify-between text-sm font-bold text-white pt-1 border-t border-[#e5e7e0]"><span>Total</span><span>₹{total.toFixed(0)}</span></div>
              <button onClick={handleSubmit} disabled={saving || !form.tableId || !form.items.length}
                className="btn-primary w-full justify-center mt-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {saving ? 'Placing...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const [orders,       setOrders]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [statusFilter, setStatusFilter] = useState('active');
  const [showModal,    setShowModal]    = useState(false);
  const { socket } = useSocket() || {};

  const fetchOrders = useCallback(async () => {
    try {
      const url = statusFilter !== 'all' && statusFilter !== 'active'
        ? `/orders?status=${statusFilter}`
        : '/orders?limit=100';
      const res  = await api.get(url);
      let data   = res.data.data || [];
      if (statusFilter === 'active') data = data.filter((o) => ACTIVE_STATUSES.includes(o.status));
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { setLoading(true); fetchOrders(); }, [fetchOrders]);

  useEffect(() => {
    if (!socket) return;
    socket.on('orderCreated', fetchOrders);
    socket.on('orderUpdated', fetchOrders);
    return () => { socket.off('orderCreated', fetchOrders); socket.off('orderUpdated', fetchOrders); };
  }, [socket, fetchOrders]);

  const handleStatusUpdate = async (id, status) => {
    try { await api.put(`/orders/${id}`, { status }); fetchOrders(); }
    catch (err) { console.error(err); }
  };

  const filterTabs = [
    { key: 'active', label: 'Active' },
    { key: 'all',    label: 'All' },
    ...Object.entries(STATUS_LABELS).map(([k, v]) => ({ key: k, label: v })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Orders</h1>
          <p className="text-gray-400 text-sm mt-0.5">{orders.length} orders shown</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchOrders} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => setShowModal(true)} className="btn-primary"><Plus size={14} />New Order</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {filterTabs.map(({ key, label }) => (
          <button key={key} onClick={() => setStatusFilter(key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${
              statusFilter === key ? 'bg-green-100 text-green-700 border-green-200' : 'text-gray-500 border-[#e5e7e0] hover:border-[#d1d5db]'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">No orders found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {orders.map((order) => (
            <OrderCard key={order._id} order={order} onStatusUpdate={handleStatusUpdate} />
          ))}
        </div>
      )}

      {showModal && <NewOrderModal onSave={(f) => api.post('/orders', f).then(() => fetchOrders())} onClose={() => setShowModal(false)} />}
    </div>
  );
}
