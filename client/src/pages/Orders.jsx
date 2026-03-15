import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, Search, Clock, MoreHorizontal, X, Check, UtensilsCrossed } from 'lucide-react';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

/* ── Status → column mapping ── */
const COLUMNS = [
  {
    key: 'new',
    label: 'New',
    statuses: ['active'],
    color: '#3b82f6',
    bgLight: '#eff6ff',
  },
  {
    key: 'inprocess',
    label: 'In process',
    statuses: ['preparing'],
    color: '#f97316',
    bgLight: '#fff7ed',
  },
  {
    key: 'issued',
    label: 'Issued',
    statuses: ['served', 'bill-requested'],
    color: '#a855f7',
    bgLight: '#faf5ff',
  },
];

const STATUS_FLOW = {
  active:           'preparing',
  preparing:        'served',
  served:           'bill-requested',
  'bill-requested': 'completed',
};

const STATUS_LABELS = {
  active:           'New',
  preparing:        'Preparing',
  served:           'Served',
  'bill-requested': 'Bill Req.',
  completed:        'Completed',
  cancelled:        'Cancelled',
};

/* Avatar initials helper */
function Avatar({ name = '?', size = 30 }) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const colors   = ['bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700',
                    'bg-purple-100 text-purple-700', 'bg-rose-100 text-rose-700'];
  const color    = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${color}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </div>
  );
}

function OrderCard({ order, onStatusUpdate, onCancel, role }) {
  const elapsed   = Math.floor((Date.now() - new Date(order.createdAt)) / 60000);
  const next      = STATUS_FLOW[order.status];
  const [menu, setMenu] = useState(false);
  const canManage = role !== 'chef';

  return (
    <div className="bg-white border border-[#e5e7e0] rounded-xl p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] space-y-3 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-shadow">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
            <UtensilsCrossed size={14} className="text-gray-500" />
          </div>
          <div>
            <p className="text-xs text-gray-400">Order No. <span className="font-semibold text-gray-700">{order.orderNumber || order._id?.slice(-4)}</span></p>
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
              <Clock size={10} /> {new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              <span className="text-gray-300 ml-1">·</span>
              <span className="text-gray-400">{elapsed}m ago</span>
            </p>
          </div>
        </div>
        <div className="relative">
          <button onClick={() => setMenu(v => !v)}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400">
            <MoreHorizontal size={14} />
          </button>
          {menu && (
            <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7e0] rounded-xl shadow-lg z-10 py-1 w-36">
              {next && (
                <button onClick={() => { onStatusUpdate(order._id, next); setMenu(false); }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 text-gray-700">
                  → {STATUS_LABELS[next]}
                </button>
              )}
              {canManage && (
                <button onClick={() => { onCancel(order._id); setMenu(false); }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-red-50 text-red-500">
                  Cancel order
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Total */}
      <p className="text-base font-bold text-gray-900">
        ₹ {(order.total ?? 0).toLocaleString('en-IN')}
        <span className="ml-2 text-xs font-normal text-gray-400">Table {order.tableNumber}</span>
      </p>

      {/* Items preview */}
      {order.items?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {order.items.slice(0, 3).map((item, i) => (
            <span key={i} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              {item.quantity}× {item.name}
            </span>
          ))}
          {order.items.length > 3 && (
            <span className="text-[10px] bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">
              +{order.items.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Client info */}
      <div className="flex items-center justify-between pt-2 border-t border-[#f3f4f6]">
        <div className="flex items-center gap-2">
          <Avatar name={order.customer?.name || order.notes || 'Guest'} size={28} />
          <div>
            <p className="text-xs font-medium text-gray-700 leading-tight">
              {order.customer?.name || 'Walk-in Guest'}
            </p>
            {order.customer?.phone && (
              <p className="text-[10px] text-gray-400">{order.customer.phone}</p>
            )}
          </div>
        </div>
        {next && (
          <button
            onClick={() => onStatusUpdate(order._id, next)}
            className="text-[10px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-1"
          >
            <Check size={10} /> {STATUS_LABELS[next]}
          </button>
        )}
      </div>
    </div>
  );
}

function NewOrderModal({ onSave, onClose }) {
  const [tables,    setTables]    = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [form,      setForm]      = useState({ tableId: '', tableNumber: 0, items: [], notes: '' });
  const [saving,    setSaving]    = useState(false);
  const [search,    setSearch]    = useState('');

  useEffect(() => {
    Promise.all([api.get('/tables'), api.get('/menu?isAvailable=true')]).then(([t, m]) => {
      setTables(t.data.data.filter(tbl => tbl.status === 'free'));
      setMenuItems(m.data.data);
    });
  }, []);

  const addItem = (item) => setForm(prev => {
    const ex = prev.items.find(i => i.menuItemId === item._id);
    if (ex) return { ...prev, items: prev.items.map(i => i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i) };
    return { ...prev, items: [...prev.items, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1 }] };
  });
  const removeItem = (id) => setForm(prev => ({ ...prev, items: prev.items.filter(i => i.menuItemId !== id) }));
  const updateQty  = (id, qty) => {
    if (qty < 1) { removeItem(id); return; }
    setForm(prev => ({ ...prev, items: prev.items.map(i => i.menuItemId === id ? { ...i, quantity: qty } : i) }));
  };

  const subtotal = form.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax      = Math.round(subtotal * 0.05 * 100) / 100;
  const total    = subtotal + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.tableId)      { alert('Select a table'); return; }
    if (!form.items.length) { alert('Add at least one item'); return; }
    setSaving(true);
    try { await onSave(form); onClose(); }
    catch (err) { alert(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const filtered   = menuItems.filter(m => m.name.toLowerCase().includes(search.toLowerCase()));
  const categories = [...new Set(filtered.map(m => m.category))];

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e5e7e0]">
          <h2 className="text-base font-semibold text-gray-900">New Order</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"><X size={16} /></button>
        </div>
        <div className="flex flex-1 overflow-hidden">
          {/* Menu list */}
          <div className="flex-1 flex flex-col border-r border-[#e5e7e0] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#e5e7e0]">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input pl-8" placeholder="Search menu..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-3 space-y-4">
              {categories.map(cat => (
                <div key={cat}>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2 capitalize">{cat}</p>
                  <div className="space-y-0.5">
                    {filtered.filter(m => m.category === cat).map(item => (
                      <button key={item._id} onClick={() => addItem(item)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left group">
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.isVeg ? 'bg-green-400' : 'bg-red-400'}`} />
                          <span className="text-sm text-gray-700 group-hover:text-gray-900">{item.name}</span>
                        </div>
                        <span className="text-sm font-semibold text-green-600 shrink-0">₹{item.price}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Right: table select + cart */}
          <div className="w-60 flex flex-col">
            <div className="px-4 py-3 border-b border-[#e5e7e0]">
              <p className="text-xs font-medium text-gray-500 mb-2">Free Tables</p>
              {tables.length === 0 ? (
                <p className="text-xs text-gray-400">No free tables</p>
              ) : (
                <div className="grid grid-cols-4 gap-1 max-h-24 overflow-y-auto">
                  {tables.map(t => (
                    <button key={t._id} onClick={() => setForm(p => ({ ...p, tableId: t._id, tableNumber: t.number ?? t.tableNumber }))}
                      className={`text-xs py-1.5 rounded-md border transition-all ${
                        form.tableId === t._id ? 'bg-green-100 border-green-200 text-green-700' : 'border-[#e5e7e0] text-gray-400 hover:border-gray-300'
                      }`}>
                      T{t.number ?? t.tableNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="px-4 py-2 border-b border-[#e5e7e0]">
              <input className="input text-xs" placeholder="Notes (optional)" value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
              {form.items.length === 0 ? (
                <p className="text-xs text-gray-400 text-center mt-4">Tap items to add →</p>
              ) : (
                form.items.map(item => (
                  <div key={item.menuItemId} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-700 truncate">{item.name}</p>
                      <p className="text-xs text-gray-400">₹{item.price}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.menuItemId, item.quantity - 1)}
                        className="w-5 h-5 bg-gray-100 rounded text-gray-500 hover:bg-gray-200 text-xs flex items-center justify-center">−</button>
                      <span className="text-xs text-gray-700 w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.menuItemId, item.quantity + 1)}
                        className="w-5 h-5 bg-gray-100 rounded text-gray-500 hover:bg-gray-200 text-xs flex items-center justify-center">+</button>
                    </div>
                    <button onClick={() => removeItem(item.menuItemId)} className="text-red-400 hover:text-red-500"><X size={11} /></button>
                  </div>
                ))
              )}
            </div>
            <div className="px-4 py-3 border-t border-[#e5e7e0] space-y-1.5">
              <div className="flex justify-between text-xs text-gray-400"><span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span></div>
              <div className="flex justify-between text-xs text-gray-400"><span>GST (5%)</span><span>₹{tax.toFixed(0)}</span></div>
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-1 border-t border-[#e5e7e0]"><span>Total</span><span>₹{total.toFixed(0)}</span></div>
              <button onClick={handleSubmit} disabled={saving || !form.tableId || !form.items.length}
                className="btn-primary w-full justify-center mt-1 disabled:opacity-50 disabled:cursor-not-allowed">
                {saving ? 'Placing…' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const [orders,    setOrders]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [showModal, setShowModal] = useState(false);
  const { socket } = useSocket() || {};
  const { user } = useAuth();
  const canManage = user?.role !== 'chef';

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders?limit=200');
      const data = res.data.data || [];
      setOrders(data.filter(o => !['completed', 'cancelled'].includes(o.status)));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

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

  const handleCancel = async (id) => {
    try { await api.put(`/orders/${id}`, { status: 'cancelled' }); fetchOrders(); }
    catch (err) { console.error(err); }
  };

  const filtered = search
    ? orders.filter(o =>
        String(o.orderNumber).includes(search) ||
        String(o.tableNumber).includes(search) ||
        o.customer?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : orders;

  return (
    <div className="space-y-5 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <h1 className="text-lg font-bold text-gray-900">
          Orders <span className="text-gray-400 font-normal text-base">({orders.length})</span>
        </h1>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-8 w-44" placeholder="Search orders…" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={fetchOrders} className="btn-secondary"><RefreshCw size={14} /></button>
          {canManage && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus size={14} /> New order
            </button>
          )}
        </div>
      </div>

      {/* Kanban */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2" style={{ minHeight: 'calc(100vh - 180px)' }}>
          {COLUMNS.map(col => {
            const colOrders = filtered.filter(o => col.statuses.includes(o.status));
            return (
              <div key={col.key} className="flex flex-col min-w-[280px] max-w-[300px] flex-1">
                {/* Column header */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-semibold text-gray-900">{col.label}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: col.color }}>
                    {colOrders.length}
                  </span>
                  {/* Colored top bar */}
                </div>
                {/* Column bar */}
                <div className="h-1 rounded-full mb-3" style={{ backgroundColor: col.color }} />

                {/* Cards */}
                <div className="flex-1 space-y-3 overflow-y-auto">
                  {colOrders.length === 0 ? (
                    <div className="text-center text-xs text-gray-400 py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                      No orders
                    </div>
                  ) : (
                    colOrders.map(order => (
                      <OrderCard key={order._id} order={order}
                        onStatusUpdate={handleStatusUpdate}
                        onCancel={handleCancel}
                        role={user?.role}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <NewOrderModal
          onSave={f => api.post('/orders', f).then(() => fetchOrders())}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
