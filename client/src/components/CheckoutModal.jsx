import { useRef, useEffect, useState } from 'react';
import Modal from './ui/Modal';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Printer, ArrowRight, Banknote, Smartphone, CreditCard, Check, Tag } from 'lucide-react';
import Receipt from './Receipt';
import api from '../utils/api';
import config from '../config/env';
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
  const receiptRef = useRef(null);
  const paidReceiptRef = useRef(null); // For already-paid order print

  // Discount States
  const [discounts, setDiscounts] = useState([]);
  const [selectedDiscountId, setSelectedDiscountId] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(null);

  // Load invoice settings and discounts whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedMethod('cash');
      setReferenceId('');
      setNotes('');
      setTransaction(null);
      setAppliedDiscount(null);
      setSelectedDiscountId('');
      
      api.get('/restaurant').then(res => setCafe(res.data.data || {}));
      api.get('/discounts').then(res => {
        const data = Array.isArray(res.data) ? res.data : (res.data.data || []);
        setDiscounts(data.filter(d => d.isActive));
      }).catch(() => {});
    }
  }, [isOpen]);

  // Calculate totals — for partial orders, customer only owes pendingAmount
  const isPartial = order?.paymentStatus === 'partial';
  const paidAmount = order?.paidAmount || 0;
  const subtotal = order?.subtotal || order?.total || 0; // Fallback logic
  const taxAmount = order?.tax || 0;
  
  // Calculate discount amount
  const discountAmount = appliedDiscount 
    ? (appliedDiscount.type === 'percentage' 
        ? (subtotal * appliedDiscount.value / 100) 
        : appliedDiscount.value)
    : 0;
  
  // For partial orders: charge only the delta; for full: charge everything
  const rawTotal = Math.max(0, subtotal - discountAmount + taxAmount);
  const pendingAmount = isPartial
    ? parseFloat(((order?.total || 0) - paidAmount).toFixed(2))
    : null;
  const finalTotal = isPartial ? Math.max(0, pendingAmount) : rawTotal;

  const handleApplyDiscount = (id) => {
    setSelectedDiscountId(id);
    if (!id) {
      setAppliedDiscount(null);
      return;
    }
    const discount = discounts.find(d => d._id === id);
    setAppliedDiscount(discount || null);
  };

  const handleCashUpiPay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      // Update the order with discount and new status
      await api.put(`/orders/${order._id}`, {
        ...(appliedDiscount && {
          discount: discountAmount,
          appliedDiscount: appliedDiscount._id,
        }),
        total: rawTotal,
        status: 'billed'
      });

      const res = await api.post('/transactions', {
        orderId: order._id,
        method: selectedMethod,
        referenceId,
        notes,
        amount: finalTotal,
        paymentType: isPartial ? 'partial' : 'full',
      });
      setTransaction(res.data.data);

      setPaidOrder({
        ...order,
        paymentStatus: 'paid',
        paymentMethod: selectedMethod,
        transactionId: res.data.data.transactionId,
        discount: discountAmount,
        total: finalTotal,
        appliedDiscount: appliedDiscount
      });
      toast.success(isPartial ? 'Extension paid!' : 'Payment recorded!');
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
      // Update the order with discount and new status
      await api.put(`/orders/${order._id}`, {
        ...(appliedDiscount && {
          discount: discountAmount,
          appliedDiscount: appliedDiscount._id,
        }),
        total: rawTotal,
        status: 'billed'
      });

      const keyRes = await api.get('/payments/key');
      const createRes = await api.post('/payments/create-order', {
        amount: finalTotal,
        receipt: order.orderNumber,
        orderId: order._id,
        paymentType: isPartial ? 'partial' : 'full',
      });
      const rzpOrder = createRes.data.data;
      const razorpayKey = config.razorpayKeyId || keyRes.data.key;

      const options = {
        key: razorpayKey,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: cafe?.name || 'Konoha Cafe',
        description: isPartial ? `Extension charge · ${order.orderNumber}` : `Order ${order.orderNumber}`,
        order_id: rzpOrder.id,
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: order._id,
              paymentType: isPartial ? 'partial' : 'full',
            });

            const { order: updatedOrder, transaction: txn } = verifyRes.data.data;
            setTransaction(txn);
            setPaidOrder({
              ...updatedOrder,
              transactionId: txn.transactionId,
              discount: discountAmount,
              total: finalTotal,
            });
            toast.success(isPartial ? 'Extension payment verified!' : 'Razorpay payment verified!');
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
          <script src="${config.tailwindCdnUrl}"></script>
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

  if (!isOpen) return null;

  // Print for already-paid orders (uses live order data, not paidOrder)
  const handlePrintPaid = () => {
    if (!paidReceiptRef.current) return;
    const content = paidReceiptRef.current.innerHTML;
    const win = window.open('', '', 'width=450,height=900');
    win.document.write(`
      <html>
        <head>
          <title>Receipt — ${order?.orderNumber || ''}</title>
          <script src="${config.tailwindCdnUrl}"></script>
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={step === 1 ? `Checkout: ${order?.orderNumber}` : 'Payment Success!'} size="lg">
      {/* ── Safety net: order already fully paid ── */}
      {order?.paymentStatus === 'paid' && step === 1 ? (
        <div className="flex flex-col items-center text-center py-8 gap-4">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center text-3xl">✅</div>
          <div>
            <p className="text-lg font-bold text-gray-900">Already Paid</p>
            <p className="text-sm text-gray-500 mt-1">
              {order.orderNumber} · ₹{(order.total ?? 0).toLocaleString('en-IN')} via {order.paymentMethod || 'N/A'}
            </p>
          </div>
          <div className="w-full bg-gray-50 rounded-xl border border-gray-100 divide-y divide-gray-100 text-sm text-left">
            {order.items?.map((item, i) => (
              <div key={i} className="flex justify-between px-4 py-2">
                <span className="text-gray-700">{item.quantity}× {item.name}</span>
                <span className="text-gray-900 font-medium">₹{item.price * item.quantity}</span>
              </div>
            ))}
            <div className="flex justify-between px-4 py-3 font-bold text-gray-900">
              <span>Total</span>
              <span>₹{(order.total ?? 0).toFixed(2)}</span>
            </div>
          </div>
          {/* Hidden receipt for printing already-paid orders */}
          <div className="hidden">
            <div ref={paidReceiptRef}>
              <Receipt order={order} cafe={cafe} transaction={null} />
            </div>
          </div>
          <div className="flex gap-2 mt-2">
            <button onClick={handlePrintPaid} className="flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 bg-white text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors">
              <Printer className="w-4 h-4" /> Print Receipt
            </button>
            <button onClick={onClose} className="px-6 py-2.5 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-black transition-colors">
              Close
            </button>
          </div>
        </div>
      ) : step === 1 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="space-y-4 border-r border-gray-100 pr-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">
              {isPartial ? 'Extension Charge' : 'Order Summary'}
            </h3>
            <div className="text-sm space-y-2">
              {isPartial ? (
                <>
                  <div className="flex justify-between text-gray-400 line-through">
                    <span>Already paid</span>
                    <span>₹{paidAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-amber-700 font-bold">
                    <span>New items (due now)</span>
                    <span>₹{pendingAmount.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Tax</span>
                    <span>₹{taxAmount.toFixed(2)}</span>
                  </div>
                </>
              )}
              
              {/* Discount Selector */}
              <div className="pt-2 border-t border-dashed">
                <label className="block text-xs font-medium text-gray-500 mb-1">Apply Discount</label>
                <select 
                  className="w-full text-sm border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
                  value={selectedDiscountId}
                  onChange={(e) => handleApplyDiscount(e.target.value)}
                >
                  <option value="">No Discount</option>
                  {discounts.map(d => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.type === 'percentage' ? `${d.value}%` : `₹${d.value}`})
                    </option>
                  ))}
                </select>
                {appliedDiscount && (
                   <div className="flex justify-between text-green-600 font-medium mt-1">
                     <span>Discount applied</span>
                     <span>- ₹{discountAmount.toFixed(2)}</span>
                   </div>
                )}
              </div>

              <div className="flex justify-between font-bold text-lg pt-4 border-t">
                <span>Total</span>
                <span>₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-3">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-3">
                {METHODS.map(m => {
                  const Icon = m.icon;
                  const active = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMethod(m.id)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                        active ? m.color + ' border-current' : 'border-gray-100 hover:border-gray-200 text-gray-500'
                      }`}
                    >
                      <Icon className="w-6 h-6 mb-1" />
                      <span className="text-xs font-semibold">{m.label}</span>
                      {active && <Check size={14} className="mt-1" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedMethod !== 'card' && selectedMethod !== 'upi' && (
              <div className="space-y-4 animate-fade-in">
                {selectedMethod === 'upi' || selectedMethod === 'cash' ? (
                  <>
                  {/* Additional fields for Cash/UPI if needed */}
                  </>
                ) : null}
              </div>
            )}
            
            <div className="space-y-2">
               <label className="text-xs text-gray-500 uppercase font-semibold">Reference / Notes (Optional)</label>
               <Input 
                 placeholder="Check number, Transaction Ref, etc." 
                 value={referenceId}
                 onChange={(e) => setReferenceId(e.target.value)}
                 className="text-sm"
               />
               <Input 
                 placeholder="Additional notes..." 
                 value={notes}
                 onChange={(e) => setNotes(e.target.value)}
                 className="text-sm"
               />
            </div>

            <Button 
               size="lg" 
               className="w-full bg-black text-white hover:bg-gray-900" 
               disabled={paying}
               onClick={selectedMethod === 'card' || (selectedMethod === 'upi' && !paying /* Assuming pure razorpay upi is handled by handleRazorpay but here we stick to manual upi or razorpay separately */) ? handleRazorpay : handleCashUpiPay}
            >
              {paying ? 'Processing...' : (
                 <>Pay ₹{finalTotal.toFixed(2)} <ArrowRight className="ml-2 w-4 h-4" /></>
              )}
            </Button>
            <p className="text-xs text-center text-gray-400 mt-2">
              Secure payment processing via Razorpay or manual entry.
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center animate-scale-in">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
          <p className="text-gray-500 mb-6">Order #{paidOrder?.orderNumber} has been billed.</p>
          
          <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100 mx-auto max-w-sm">
             <div className="hidden">
               <div ref={receiptRef}>
                 <Receipt order={paidOrder} cafe={cafe} transaction={transaction} />
               </div>
             </div>
             <p className="text-sm text-gray-500 mb-2">Receipt ready for printing</p>
             <div className="flex justify-center gap-2">
               <Button variant="outline" onClick={handlePrint}>
                 <Printer className="w-4 h-4 mr-2" /> Print Receipt
               </Button>
               <Button onClick={onClose}>Close</Button>
             </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
