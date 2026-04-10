import { useRef, useEffect, useState } from 'react';
import Modal from './ui/Modal';
import { Button } from './ui/button';
import { Printer, Download, X } from 'lucide-react';
import Receipt from './Receipt';
import api from '../utils/api';
import config from '../config/env';

export default function BillingPreviewModal({ isOpen, onClose, order, onConfirm, isConfirming, confirmActionText }) {
  const [cafe, setCafe] = useState(null);
  const receiptRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      api.get('/restaurant')
        .then(res => setCafe(res.data.data))
        .catch(err => console.error("Could not load invoice settings:", err));
    }
  }, [isOpen]);

  const handlePrint = () => {
    if (!receiptRef.current) return;
    
    const printContent = receiptRef.current.innerHTML;
    const printWindow = window.open('', '', 'width=400,height=800');
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Print Receipt</title>
          <script src="${config.tailwindCdnUrl}"></script>
          <style>
            @page { margin: 0; }
            body { padding: 20px; font-family: monospace; display: flex; justify-content: center; background: white; color: black; }
          </style>
        </head>
        <body>
          <div style="width: 320px; max-width: 100%;" class="font-mono text-sm tracking-tight">
            ${printContent}
          </div>
          <script>
            setTimeout(() => {
              window.print();
              window.close();
            }, 500);
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!order) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Billing Preview">
      <div className="flex flex-col h-[70vh] lg:h-[60vh]">
        {/* Scrollable Receipt Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 rounded-lg border border-gray-200 p-6 flex justify-center mb-4 inner-shadow">
          <Receipt ref={receiptRef} order={order} invoice={cafe?.invoice} />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-gray-200 mt-auto">
          <Button variant="outline" className="flex-1 gap-2" onClick={onClose} disabled={isConfirming}>
            <X size={16} /> Cancel
          </Button>

          <Button variant="secondary" className="flex-1 gap-2 border border-gray-300" onClick={handlePrint}>
            <Printer size={16} /> Print Receipt
          </Button>

          <Button className="flex-1 gap-2 bg-green-600 hover:bg-green-700" onClick={onConfirm} disabled={isConfirming}>
             {isConfirming ? 'Processing...' : (confirmActionText || 'Confirm Checkout')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
