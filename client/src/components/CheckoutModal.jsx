import { useRef, useEffect, useState } from 'react';
import Modal from './ui/Modal';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Printer, ArrowRight, Banknote, Smartphone, CreditCard, Check } from 'lucide-react';
import Receipt from './Receipt';
import api from '../utils/api';
import toast from 'react-hot-toast';

const METHODS = [
  { id: 'cash', label: 'Cash', icon: Banknote, color: 'text-green-700 border-green-300 bg-green-50 hover:bg-green-100' },
  { id: 'upi', label: 'UPI', icon: Smartphone, color: 'text-purple-700 border-purple-300 bg-purple-50 hover:bg-purple-100' },
  { id: 'card', label: 'Card', icon: CreditCard, color: 'text-blue-700 border-blue-300 bg-blue-50 hover:bg-blue-100' },
];

export default function CheckoutModal({ isOpen, onClose, order, onPaymentComplete }) {
  const [step, setStep] = useState(1); // 1 = Payment, 2 = Invoice
  const [selectedMethod, setSelectedMethod] = useState('cash');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');
  const [paying, setPaying] = useState(false);
  const [transaction, setTransaction] = useState(null);
  const [cafe, setCafe] = useState(null);
  const [paidOrder, setPaidOrder] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const receiptRef = useRef(null);

  // Load invoice settings whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedMethod('cash');
      setReferenceId('');
      setNotes('');
      setTransaction(null);
      api.get('/restaurant').then(res => setCafe(res.data.data));
    }
  }, [isOpen]);

  const handleCashUpiPay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const res = await api.post('/transactions', {
        orderId: order._id,
        method: selectedMethod,
        referenceId,
        notes,
      });
      setTransaction(res.data.data);
      // Build a merged order with payment details for the receipt
      setPaidOrder({
        ...order,
        paymentStatus: 'paid',
        paymentMethod: selectedMethod,
        transactionId: res.data.data.transactionId,
      });
      toast.success('Payment recorded!');
      setStep(2);
      if (onPaymentComplete) onPaymentComplete();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleRazorpay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const keyRes = await api.get('/payments/key');
      const createRes = await api.post('/payments/create-order', {
        amount: order.total,
        receipt: order.orderNumber,
        orderId: order._id,
      });
      const rzpOrder = createRes.data.data;

      const options = {
        key: keyRes.data.key,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: cafe?.name || 'Konoha Cafe',
        description: `Order ${order.orderNumber}`,
        order_id: rzpOrder.id,
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: order._id,
            });

            const { order: updatedOrder, transaction: txn } = verifyRes.data.data;
            setTransaction(txn);
            setPaidOrder({
              ...updatedOrder,
              transactionId: txn.transactionId,
            });
            toast.success('Razorpay payment verified!');
            setStep(2);
            if (onPaymentComplete) onPaymentComplete();
          } catch {
            toast.error('Payment verification failed');
          } finally {
            setPaying(false);
          }
        },
        prefill: {
          name: order.clientId?.name || 'Guest',
          contact: order.clientId?.phone || '',
        },
        theme: { color: cafe?.invoice?.brandColor || '#16a34a' },
        modal: {
          ondismiss: () => { setPaying(false); toast('Payment cancelled', { icon: '⚠️' }); },
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate Razorpay');
      setPaying(false);
    }
  };

  const handlePrint = () => {
    if (!receiptRef.current) return;
    const content = receiptRef.current.innerHTML;
    const win = window.open('', '', 'width=450,height=900');
    win.document.write(`
      <html>
        <head>
          <title>Receipt — ${paidOrder?.orderNumber || ''}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page { margin: 0; }
            body { padding: 20px; font-family: monospace; display: flex; justify-content: center; background: white; color: black; }
          </style>
        </head>
        <body>
          <div style="width:320px; max-width:100%;" class="font-mono text-sm tracking-tight">${content}</div>
          <script>setTimeout(() => { window.print(); window.close(); }, 500);</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handlePrintAndComplete = async () => {
    handlePrint();
    setIsCompleting(true);
    try {
      await api.put(`/orders/${order._id}`, { status: 'completed' });
      toast.success('Order completed & moved to history');
      if (onPaymentComplete) onPaymentComplete();
      onClose();
    } catch (err) {
      toast.error('Failed to finalize order');
    } finally {
      setIsCompleting(false);
    }
  };

  if (!order) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={step === 1 ? `Checkout — ${order.orderNumber}` : 'Payment Successful · Invoice'}
      size={step === 2 ? 'lg' : 'md'}
    >
      {/* ─────────────── STEP 1: PAYMENT ─────────────── */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Amount */}
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-5 text-white text-center space-y-1">
            <p className="text-sm opacity-70">Amount Due</p>
            <p className="text-4xl font-black tracking-tighter">₹{order.total?.toLocaleString('en-IN')}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-2 text-[11px] opacity-60">
              <span>Order {order.orderNumber}</span>
              {order.tableNumber && <span>· Table {order.tableNumber}</span>}
              <span>· {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-2 uppercase tracking-wider">Select Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map(m => {
                const Icon = m.icon;
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMethod(m.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all font-semibold text-xs ${
                      active
                        ? m.color + ' border-current shadow-md scale-[1.02]'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <Icon size={20} />
                    {m.label}
                    {active && <Check size={12} className="absolute opacity-0" />}
                  </button>
                );
              })}
            </div>

            {/* Razorpay option */}
            <button
              onClick={() => setSelectedMethod('razorpay')}
              className={`mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 transition-all font-semibold text-xs ${
                selectedMethod === 'razorpay'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-[1.01]'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <CreditCard size={14} /> Razorpay (Online)
            </button>
          </div>

          {/* Reference ID (for UPI / Card) */}
          {(selectedMethod === 'upi' || selectedMethod === 'card') && (
            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                {selectedMethod === 'upi' ? 'UPI Reference / UTR No.' : 'Card Approval / Auth Code'}
                <span className="text-gray-400 font-normal ml-1">(Optional)</span>
              </label>
              <Input
                placeholder={selectedMethod === 'upi' ? 'e.g. 123456789012' : 'e.g. AUTH1234'}
                value={referenceId}
                onChange={e => setReferenceId(e.target.value)}
              />
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">Internal Notes <span className="font-normal text-gray-400">(Optional)</span></label>
            <Input
              placeholder="e.g. Tip received, corporate billing..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={paying}>Cancel</Button>
            <Button
              className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
              onClick={selectedMethod === 'razorpay' ? handleRazorpay : handleCashUpiPay}
              disabled={paying}
            >
              {paying ? 'Processing...' : (
                <><ArrowRight size={15} /> Confirm Payment</>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* ─────────────── STEP 2: INVOICE RECEIPT ─────────────── */}
      {step === 2 && (
        <div className="space-y-4">
          {/* Success Banner */}
          <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl p-3">
            <div className="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center shrink-0">
              <Check size={18} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-green-800">Payment Received!</p>
              {transaction && (
                <p className="text-xs text-green-600 font-mono mt-0.5">{transaction.transactionId}</p>
              )}
            </div>
          </div>

          {/* Scrollable Receipt */}
          <div className="overflow-y-auto max-h-[55vh] flex justify-center bg-gray-50 rounded-xl p-4 border border-gray-200">
            <Receipt
              ref={receiptRef}
              order={paidOrder}
              invoice={{ ...(cafe?.invoice || {}), transactionId: transaction?.transactionId }}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1 text-gray-500" onClick={onClose}>
              Keep Active
            </Button>
            <Button className="flex-[2] gap-2 bg-blue-600 hover:bg-blue-700" onClick={handlePrintAndComplete} disabled={isCompleting}>
              {isCompleting ? 'Finalizing...' : <><Printer size={15} /> Print & Complete Order</>}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
