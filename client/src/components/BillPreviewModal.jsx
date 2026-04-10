import { useRef, useEffect, useState } from 'react';
import Modal from './ui/Modal';
import { Button } from './ui/button';
import { Printer, X } from 'lucide-react';
import Receipt from './Receipt';
import api from '../utils/api';
import config from '../config/env';

export default function BillPreviewModal({ isOpen, onClose, order }) {
  const receiptRef = useRef(null);
  const [cafe, setCafe] = useState(null);

  useEffect(() => {
    if (isOpen) {
      api.get('/restaurant').then(res => setCafe(res.data.data)).catch(console.error);
    }
  }, [isOpen]);

  const handlePrint = () => {
    if (!receiptRef.current) return;
    const content = receiptRef.current.innerHTML;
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

  if (!order) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Bill Preview — ${order.orderNumber}`}
      size="md"
    >
      <div className="space-y-4">
        {/* Scrollable Receipt Preview */}
        <div className="overflow-y-auto max-h-[60vh] flex justify-center bg-gray-50 rounded-xl p-4 border border-[#e5e7e0] shadow-inner">
          <Receipt
            ref={receiptRef}
            order={order}
            invoice={{ ...(cafe?.invoice || {}), transactionId: order.transactionId }}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Close
          </Button>
          <Button className="flex-[2] gap-2 bg-blue-600 hover:bg-blue-700 text-white" onClick={handlePrint}>
            <Printer size={16} /> Print / Regenerate Bill
          </Button>
        </div>
      </div>
    </Modal>
  );
}
