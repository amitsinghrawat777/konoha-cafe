import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Search, FileText } from 'lucide-react';
import api from '../utils/api';
import BillPreviewModal from '../components/BillPreviewModal';
import { useSocket } from '../context/SocketContext';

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

export default function Bills() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [previewOrder, setPreviewOrder] = useState(null);
  const { socket } = useSocket() || {};

  const fetchBills = useCallback(async () => {
    try {
      const res = await api.get('/orders?limit=500');
      // Filter only finished orders for the "Bills" view
      const history = (res.data.data || []).filter(o => ['completed', 'cancelled'].includes(o.status));
      setBills(history);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  useEffect(() => {
    if (!socket) return;
    socket.on('orderCreated', fetchBills);
    socket.on('orderUpdated', fetchBills);
    return () => { socket.off('orderCreated', fetchBills); socket.off('orderUpdated', fetchBills); };
  }, [socket, fetchBills]);

  const searchFiltered = search
    ? bills.filter(o =>
        String(o.orderNumber).includes(search) ||
        String(o.tableNumber).includes(search) ||
        o.clientId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        o.clientId?.phone?.includes(search)
      )
    : bills;

  return (
    <div className="space-y-5 h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 bg-white p-3 rounded-xl border border-[#e5e7e0] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
            <FileText size={16} className="text-green-600" />
          </div>
          <h1 className="text-lg font-bold text-gray-900 hidden sm:block">Saved Bills</h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-8 w-full sm:w-60" placeholder="Search bill no or customer…" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={fetchBills} className="btn-secondary" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40 flex-1">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-xl border border-[#e5e7e0] shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-auto flex-1 max-h-[calc(100vh-180px)]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-gray-50 z-10 shadow-sm">
                <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="p-4 w-40">Date & Time</th>
                  <th className="p-4">Bill No</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Status & Method</th>
                  <th className="p-4 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7e0]">
                {searchFiltered.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-12 text-center text-gray-400 text-sm">
                      <FileText size={32} className="mx-auto text-gray-300 mb-3" />
                      No bills found.
                    </td>
                  </tr>
                ) : (
                  searchFiltered.map(bill => (
                    <tr 
                      key={bill._id} 
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => setPreviewOrder(bill)}
                    >
                      <td className="p-4 text-xs text-gray-600">
                        <div>{new Date(bill.createdAt).toLocaleDateString()}</div>
                        <div className="text-gray-400 mt-0.5">{new Date(bill.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-gray-900 text-sm">{bill.orderNumber}</div>
                        {bill.tableNumber && (
                           <div className="text-[10px] text-gray-500 mt-0.5">Table {bill.tableNumber}</div>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Avatar name={bill.clientId?.name || bill.notes || 'Guest'} size={24} />
                          <div>
                            <div className="text-xs font-semibold text-gray-700">{bill.clientId?.name || 'Walk-in Guest'}</div>
                            {bill.clientId?.phone && <div className="text-[10px] text-gray-500">{bill.clientId.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          {bill.paymentStatus === 'paid' ? (
                            <span className="text-[9px] font-bold bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-sm">PAID</span>
                          ) : (
                            <span className="text-[9px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded-sm">UNPAID</span>
                          )}
                          <span className="text-[10px] text-gray-500 font-semibold uppercase">{bill.paymentMethod || 'cash'}</span>
                        </div>
                        {bill.status === 'cancelled' && (
                          <div className="text-[10px] font-bold text-red-600 mt-1">CANCELLED</div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="font-bold text-sm text-gray-900">₹{bill.total.toLocaleString('en-IN')}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5">{bill.items?.length || 0} items</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <BillPreviewModal
        isOpen={!!previewOrder}
        onClose={() => setPreviewOrder(null)}
        order={previewOrder}
      />
    </div>
  );
}
