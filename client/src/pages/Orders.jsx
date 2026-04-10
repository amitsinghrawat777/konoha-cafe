import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, Search, Clock, MoreHorizontal, X, Check, UtensilsCrossed, CreditCard, IndianRupee, Smartphone, Banknote, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import NewOrderModal from '../components/NewOrderModal';
import CheckoutModal from '../components/CheckoutModal';
import BillPreviewModal from '../components/BillPreviewModal';
import MpinModal from '../components/MpinModal';
import { needsMpinGate, isMpinSessionValid } from '../utils/permissions';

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

function OrderCard({ order, onStatusUpdate, onCancel, onPayRazorpay, role, onEdit, onInitiateCheckout }) {
  const elapsed   = Math.floor((Date.now() - new Date(order.createdAt)) / 60000);
  const next      = STATUS_FLOW[order.status];
  const [menu, setMenu] = useState(false);
  const [paying, setPaying] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const canManage = role !== 'chef';
  const showPayBtn = (['bill-requested'].includes(order.status) || order.paymentStatus === 'partial')
    && order.paymentStatus !== 'paid';

  const handleStatusClick = async (e, status, paymentMethod) => {
    e.stopPropagation();
    if (updating) return;
    setUpdating(true);
    await onStatusUpdate(order._id, status, paymentMethod);
    setUpdating(false);
    setMenu(false);
  };

  return (
    <div 
      onClick={(e) => { if (!e.target.closest('button')) onEdit(order); }}
      className="bg-white border border-[#e5e7e0] rounded-xl p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] space-y-3 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-shadow cursor-pointer relative group">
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
          <button onClick={(e) => { e.stopPropagation(); setConfirmCancel(false); setMenu(v => !v); }}
            className={`p-1.5 rounded-lg transition-colors ${menu ? 'bg-gray-100 text-gray-700' : 'hover:bg-gray-100 text-gray-400'}`}>
            <MoreHorizontal size={14} />
          </button>
          {menu && (
            <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7e0] rounded-xl shadow-xl z-20 py-1 w-44 origin-top-right animate-scale-in" onClick={e => e.stopPropagation()}>
              {confirmCancel ? (
                <div className="px-3 py-2.5 animate-fade-in">
                  <p className="text-[11px] font-bold text-red-600 mb-2 leading-tight">Are you completely sure you want to cancel this order?</p>
                  <div className="flex gap-1.5">
                    <button onClick={() => setConfirmCancel(false)} className="flex-1 py-1.5 bg-gray-100 font-bold hover:bg-gray-200 active:scale-95 text-gray-700 rounded-lg text-xs transition-all tracking-wide shadow-sm hover:shadow">No</button>
                    <button onClick={async () => { setUpdating(true); await onCancel(order._id); setMenu(false); }} className="flex-1 py-1.5 bg-red-600 font-bold hover:bg-red-700 active:scale-95 text-white rounded-lg text-xs shadow-sm transition-all tracking-wide hover:shadow">Yes, cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  {next && (
                    <button onClick={(e) => {
                        if (next === 'bill-requested') {
                          e.stopPropagation();
                          onInitiateCheckout(order, 'bill-request');
                          setMenu(false);
                        } else {
                          handleStatusClick(e, next);
                        }
                      }}
                      disabled={updating}
                      className="w-full text-left px-3 py-2.5 text-xs font-semibold hover:bg-green-50 text-gray-700 flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      {updating ? <Loader2 size={12} className="animate-spin text-green-600" /> : <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />}
                      Mark as {STATUS_LABELS[next]}
                    </button>
                  )}
                  {/* Complete Order shortcut for paid orders */}
                  {order.paymentStatus === 'paid' && order.status !== 'completed' && canManage && (
                    <button
                      onClick={(e) => { handleStatusClick(e, 'completed'); }}
                      disabled={updating}
                      className="w-full text-left px-3 py-2.5 text-xs font-semibold hover:bg-green-50 text-green-700 flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-b border-gray-100"
                    >
                      {updating ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                      Complete & close table
                    </button>
                  )}
                  {canManage && (
                    <button onClick={(e) => { e.stopPropagation(); setConfirmCancel(true); }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-red-50 text-red-600 transition-colors mt-0.5 border-t border-gray-100">
                      Cancel Order
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Total + Payment badge */}
      <p className="text-base font-bold text-gray-900 flex items-center gap-2">
        ₹ {(order.total ?? 0).toLocaleString('en-IN')}
        <span className="text-xs font-normal text-gray-400">Table {order.tableNumber}</span>
        {order.paymentStatus === 'paid' && (
          <span className="text-[9px] font-semibold bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">PAID</span>
        )}
        {order.paymentStatus === 'partial' && (
          <span className="text-[9px] font-semibold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">
            +EXT ₹{((order.total ?? 0) - (order.paidAmount ?? 0)).toFixed(0)} DUE
          </span>
        )}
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
          <Avatar name={order.clientId?.name || order.notes || 'Guest'} size={28} />
          <div>
            <p className="text-xs font-medium text-gray-700 leading-tight">
              {order.clientId?.name || 'Walk-in Guest'}
            </p>
            {order.clientId?.phone && (
              <p className="text-[10px] text-gray-400">{order.clientId.phone}</p>
            )}
          </div>
        </div>
        {next && order.status !== 'bill-requested' && (
          <button
            onClick={(e) => {
              if (next === 'bill-requested') {
                e.stopPropagation();
                onInitiateCheckout(order);
              } else {
                handleStatusClick(e, next);
              }
            }}
            disabled={updating}
            className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all shadow-sm active:scale-95 border ${
              updating ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'text-green-700 bg-green-50 hover:bg-green-100 hover:border-green-300 border-green-200 cursor-pointer'
            }`}
          >
            {updating ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
            {updating ? 'Updating...' : STATUS_LABELS[next]}
          </button>
        )}
        {/* Complete Order — paid orders can skip to completed directly */}
        {order.paymentStatus === 'paid' && order.status !== 'completed' && canManage && (
          <button
            onClick={(e) => { e.stopPropagation(); handleStatusClick(e, 'completed'); }}
            disabled={updating}
            className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all shadow-sm active:scale-95 border ${
              updating ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'text-green-700 bg-green-100 hover:bg-green-200 border-green-300 cursor-pointer'
            }`}
          >
            {updating ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
            {updating ? 'Updating...' : 'Complete Order'}
          </button>
        )}
        {showPayBtn && (
          <div className="flex flex-col gap-1.5 items-end" onClick={e => e.stopPropagation()}>
            <div className="flex gap-1.5 items-center">
              <button
                onClick={(e) => { e.stopPropagation(); onInitiateCheckout(order); }}
                disabled={updating}
                className="text-[10px] font-bold text-gray-700 bg-white border border-gray-200 px-2.5 py-1.5 rounded-lg shadow-sm hover:bg-gray-50 active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {updating ? <Loader2 size={10} className="animate-spin" /> : <Banknote size={10} />} Cash
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onInitiateCheckout(order); }}
                disabled={updating}
                className="text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1.5 rounded-lg shadow-sm hover:bg-purple-100 active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {updating ? <Loader2 size={10} className="animate-spin" /> : <Smartphone size={10} />} UPI
              </button>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onInitiateCheckout(order); }}
              disabled={paying}
              className="text-[10px] font-bold text-white bg-blue-600 px-2 shadow-sm flex-1 w-full py-1.5 rounded-lg hover:bg-blue-700 active:scale-95 transition-all flex justify-center items-center gap-1.5 disabled:opacity-50"
            >
              {paying ? <Loader2 size={10} className="animate-spin" /> : <CreditCard size={10} />} {paying ? 'Wait…' : `Razorpay ₹${order.total}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}



export default function Orders() {
  const location = useLocation();
  const navigate = useNavigate();
  const [orders,    setOrders]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [previewOrder, setPreviewOrder] = useState(null);
  const [showMpinModal, setShowMpinModal] = useState(false);
  const { socket } = useSocket() || {};
  const { user } = useAuth();
  const canManage = user?.role !== 'chef';

  const openNewOrderModal = useCallback(() => {
    setEditingOrder(null);
    setActiveTab('active');
    setShowModal(true);
  }, []);

  const tryOpenNewOrderModal = useCallback(() => {
    if (needsMpinGate(user?.role) && user?.hasMpin && !isMpinSessionValid()) {
      setShowMpinModal(true);
    } else {
      openNewOrderModal();
    }
  }, [user, openNewOrderModal]);

  const onMpinSuccess = () => {
    setShowMpinModal(false);
    openNewOrderModal();
  };

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders?limit=500');
      setOrders(res.data.data || []);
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

  useEffect(() => {
    if (!canManage || !location.state?.openNewOrder) return;

    tryOpenNewOrderModal();
    navigate(location.pathname, { replace: true, state: null });
  }, [canManage, location.state, location.pathname, navigate, tryOpenNewOrderModal]);

  const handleStatusUpdate = async (id, status, paymentMethod = null) => {
    try { 
      const payload = { status };
      if (paymentMethod) {
        payload.paymentStatus = 'paid';
        payload.paymentMethod = paymentMethod;
      }
      await api.put(`/orders/${id}`, payload); 
      fetchOrders(); 
    }
    catch (err) { console.error(err); }
  };

  const handleCancel = async (id) => {
    try { await api.put(`/orders/${id}`, { status: 'cancelled' }); fetchOrders(); }
    catch (err) { console.error(err); }
  };

  const handleInitiateCheckout = (order) => {
    if (order.paymentStatus === 'paid') {
      toast('This order is already paid ✅', { icon: '💳' });
      return;
    }
    setCheckoutOrder(order);
  };

  const searchFiltered = search
    ? orders.filter(o =>
        String(o.orderNumber).includes(search) ||
        String(o.tableNumber).includes(search) ||
        o.clientId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        o.clientId?.phone?.includes(search)
      )
    : orders;
    
  const activeOrders = searchFiltered.filter(o => !['completed', 'cancelled'].includes(o.status));
  const historyOrders = searchFiltered.filter(o => ['completed', 'cancelled'].includes(o.status));

  return (
    <div className="space-y-5 h-full flex flex-col">
      {/* Header area with tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 bg-white p-3 rounded-xl border border-[#e5e7e0] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-gray-900 hidden sm:block">Orders</h1>
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('active')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                activeTab === 'active' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Active ({activeOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                activeTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              History ({historyOrders.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-8 w-full sm:w-44" placeholder="Search orders…" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={fetchOrders} className="btn-secondary" title="Refresh">
            <RefreshCw size={14} />
          </button>
          {canManage && activeTab === 'active' && (
            <button onClick={tryOpenNewOrderModal} className="btn-primary flex items-center gap-1.5">
              <Plus size={14} /> <span className="hidden sm:inline">New order</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex items-center justify-center h-40 flex-1">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeTab === 'active' ? (
        <div className="flex gap-4 overflow-x-auto pb-2 flex-1" style={{ minHeight: 'calc(100vh - 180px)' }}>
          {COLUMNS.map(col => {
            const colOrders = activeOrders.filter(o => col.statuses.includes(o.status));
            return (
              <div key={col.key} className="flex flex-col min-w-[280px] max-w-[300px] flex-1">
                {/* Column header */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-semibold text-gray-900">{col.label}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: col.color }}>
                    {colOrders.length}
                  </span>
                </div>
                {/* Column bar */}
                <div className="h-1 rounded-full mb-3" style={{ backgroundColor: col.color }} />

                {/* Cards */}
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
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
                        onEdit={(o) => { setEditingOrder(o); setShowModal(true); }}
                        onInitiateCheckout={(o) => setCheckoutOrder(o)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-xl border border-[#e5e7e0] shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-auto flex-1 h-[calc(100vh-180px)]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-gray-50 z-10">
                <tr className="border-b border-[#e5e7e0] text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="p-4 w-40">Date & Time</th>
                  <th className="p-4">Order ID & Status</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Total & Payment</th>
                  <th className="p-4 w-24">Items</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7e0]">
                {historyOrders.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-400 text-sm">
                      No history found.
                    </td>
                  </tr>
                ) : (
                  historyOrders.map(order => (
                    <tr key={order._id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setPreviewOrder(order)}>
                      <td className="p-4 text-xs text-gray-600">
                        <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                        <div className="text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-gray-900 text-sm">{order.orderNumber}</div>
                        <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex mt-1 uppercase ${
                          order.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {STATUS_LABELS[order.status] || order.status}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Avatar name={order.customer?.name || order.notes || 'Guest'} size={24} />
                          <div>
                            <div className="text-xs font-semibold text-gray-700">{order.customer?.name || 'Walk-in Guest'}</div>
                            {order.customer?.phone && <div className="text-[10px] text-gray-500">{order.customer.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-sm text-gray-900">₹{order.total}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          {order.paymentStatus === 'paid' ? (
                            <span className="text-[9px] font-semibold bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-sm">PAID</span>
                          ) : (
                            <span className="text-[9px] font-semibold bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded-sm">UNPAID</span>
                          )}
                          <span className="text-[10px] text-gray-500 capitalize">{order.paymentMethod || 'cash'}</span>
                        </div>
                      </td>
                      <td className="p-4 text-xs text-gray-500">
                        {order.items?.length > 0 ? (
                          <div className="flex items-center gap-1 truncate w-40" title={order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}>
                            <span className="font-semibold text-gray-700">{order.items.length}</span> items
                          </div>
                        ) : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <NewOrderModal
          existingOrder={editingOrder}
          onSave={async (f) => {
            if (editingOrder) {
               await api.put(`/orders/${editingOrder._id}`, f);
               toast.success('Order updated');
            } else {
               await api.post('/orders', f);
               toast.success('Order placed');
            }
            fetchOrders();
          }}
          onClose={() => { setShowModal(false); setEditingOrder(null); }}
        />
      )}

      <CheckoutModal
        isOpen={!!checkoutOrder}
        onClose={() => setCheckoutOrder(null)}
        order={checkoutOrder}
        onPaymentComplete={() => fetchOrders()}
      />

      <BillPreviewModal
        isOpen={!!previewOrder}
        onClose={() => setPreviewOrder(null)}
        order={previewOrder}
      />

      <MpinModal
        isOpen={showMpinModal}
        onSuccess={onMpinSuccess}
        onCancel={() => setShowMpinModal(false)}
        title="Enter MPIN for New Order"
      />
    </div>
  );
}
