import { useEffect } from 'react';
import { X, CreditCard } from 'lucide-react';

export default function SubscriptionBillingModal({ isOpen, onClose }) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-[#0f1217] border border-gray-800 rounded-2xl shadow-2xl text-gray-100">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-violet-500/20 text-violet-300">
              <CreditCard size={16} />
            </span>
            <div>
              <h3 className="text-base font-semibold text-white">Subscription and Billing</h3>
              <p className="text-xs text-gray-400">Manage your plan and payment records</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            aria-label="Close billing modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-10 text-center">
          <p className="text-sm text-gray-300">Billing details will be available here.</p>
        </div>
      </div>
    </div>
  );
}
