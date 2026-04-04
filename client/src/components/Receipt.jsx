import { forwardRef } from 'react';

const Receipt = forwardRef(({ order, invoice }, ref) => {
  // Safe defaults
  const brandColor = invoice?.brandColor || '#1a1a1a';
  const logoUrl = invoice?.logoUrl || '';
  const taxNumber = invoice?.taxNumber || '';
  const headerText = invoice?.headerText || 'Thank you for dining with us!';
  const footerText = invoice?.footerText || 'Please visit us again.';
  const terms = invoice?.terms || '';

  // Order formatting
  const items = order?.items || [];
  const subtotal = order?.subtotal || 0;
  const tax = order?.tax || 0;
  const discount = order?.discount || 0;
  const total = order?.total || 0;
  const orderNumber = order?.orderNumber || 'PREVIEW';
  const date = order?.createdAt ? new Date(order.createdAt).toLocaleString() : new Date().toLocaleString();

  return (
    <div 
      ref={ref} 
      className="bg-white text-black p-6 w-[320px] max-w-full mx-auto font-mono text-sm tracking-tight print-receipt-wrapper relative shadow-sm border"
      style={{ '--brand': brandColor }}
    >
      {/* HEADER SECTION */}
      <div className="text-center mb-6 space-y-2">
        {logoUrl && (
          <img src={logoUrl} alt="Logo" className="max-w-[120px] max-h-[80px] object-contain mx-auto mb-3" />
        )}
        <h2 className="text-xl font-bold uppercase tracking-widest break-words" style={{ color: brandColor }}>
          {headerText}
        </h2>
        
        {taxNumber && <p className="text-[11px] text-gray-500">GST/TAX: {taxNumber}</p>}
        <p className="text-[10px] text-gray-400 border-b border-dashed border-gray-300 pb-3 mt-2">{date}</p>
        
        <div className="flex justify-between items-center text-xs font-bold pt-2">
          <span>Order No:</span>
          <span>{orderNumber}</span>
        </div>
        {order?.tableNumber && (
          <div className="flex justify-between items-center text-xs font-bold">
            <span>Table:</span>
            <span>{order?.tableNumber}</span>
          </div>
        )}
      </div>

      {/* ITEMS LIST */}
      <div className="border-b border-dashed border-gray-300 pb-4 mb-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-2 text-gray-500 font-semibold w-8">Qty</th>
              <th className="py-2 text-gray-500 font-semibold">Item</th>
              <th className="py-2 text-gray-500 font-semibold text-right">Amt</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={3} className="py-4 text-center text-gray-400 italic">No items</td></tr>
            ) : items.map((item, idx) => (
              <tr key={idx} className="align-top">
                <td className="py-1.5 font-semibold text-gray-800">{item.quantity}x</td>
                <td className="py-1.5 pr-2">
                  <span className="font-semibold text-gray-800">{item.name}</span>
                  {item.notes && <p className="text-[10px] text-gray-500 italic mt-0.5">* {item.notes}</p>}
                </td>
                <td className="py-1.5 text-right font-medium text-gray-900 border-l border-transparent">
                  {(item.price * item.quantity).toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* SUBTOTALS */}
      <div className="space-y-1.5 text-xs mb-4">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>{subtotal.toLocaleString('en-IN')}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-red-500">
            <span>Discount</span>
            <span>-{discount.toLocaleString('en-IN')}</span>
          </div>
        )}
        {tax > 0 && (
          <div className="flex justify-between text-gray-600">
            <span>Tax</span>
            <span>{tax.toLocaleString('en-IN')}</span>
          </div>
        )}
      </div>

      {/* TOTAL */}
      <div className="border-t-2 border-dashed border-gray-400 pt-3 pb-4 mb-6">
        <div className="flex justify-between items-center text-lg font-black uppercase">
          <span>Total</span>
          <span style={{ color: brandColor }}>₹ {total.toLocaleString('en-IN')}</span>
        </div>
        {order?.paymentStatus === 'paid' ? (
          <div className="text-right text-[10px] mt-1 font-bold text-gray-400 uppercase">
            PAYMENT STATUS: PAID (VIA {order.paymentMethod || 'CASH'})
          </div>
        ) : (
          <div className="text-right text-[10px] mt-1 font-bold text-red-500 uppercase">
            PAYMENT STATUS: UNPAID
          </div>
        )}
        {(order?.transactionId || invoice?.transactionId) && (
          <div className="flex justify-between items-center mt-2 pt-2 border-t border-dashed border-gray-200">
            <span className="text-[10px] text-gray-500 font-semibold">TXN ID</span>
            <span className="text-[10px] font-mono font-bold text-gray-700">{order.transactionId || invoice.transactionId}</span>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="text-center space-y-2">
        <p className="text-xs font-semibold text-gray-700">{footerText}</p>
        {terms && (
          <p className="text-[9px] text-gray-400 px-4 leading-tight border-t border-gray-100 pt-3 mt-3">{terms}</p>
        )}
      </div>
    </div>
  );
});

Receipt.displayName = 'Receipt';
export default Receipt;
