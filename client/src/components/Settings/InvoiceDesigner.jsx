import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Save } from 'lucide-react';
import Receipt from '../Receipt';
import config from '../../config/env';

export default function InvoiceDesigner({ cafe, setCafe, onSave, saving }) {
  const invoiceData = cafe?.invoice || {
    logoUrl: '',
    brandColor: '#16a34a',
    taxNumber: '',
    headerText: 'Thank you for dining with us!',
    footerText: 'Please visit again.',
    terms: 'Non-refundable.',
  };

  const [form, setForm] = useState(invoiceData);

  const update = (k, v) => {
    const updated = { ...form, [k]: v };
    setForm(updated);
    setCafe(prev => ({ ...prev, invoice: updated }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave({ ...cafe, invoice: form });
  };

  // Mock order for real-time preview
  const mockOrder = {
    orderNumber: 'ORD-0001',
    tableNumber: 4,
    items: [
      { name: 'Ramen Bowl', quantity: 2, price: 500, notes: 'Extra spicy' },
      { name: 'Iced Matcha', quantity: 1, price: 200 }
    ],
    subtotal: 1200,
    tax: 60,
    discount: 50,
    total: 1210,
    paymentStatus: 'paid',
    paymentMethod: 'UPI'
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <Card>
        <CardHeader>
          <CardTitle>Invoice Designer</CardTitle>
          <CardDescription>Customize the look and feel of your printed receipts</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Brand Color</label>
                <div className="flex gap-2">
                  <Input type="color" value={form.brandColor} onChange={e => update('brandColor', e.target.value)} className="w-12 h-9 p-1" />
                  <Input type="text" value={form.brandColor} onChange={e => update('brandColor', e.target.value)} className="flex-1 font-mono uppercase" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Tax/GST Number</label>
                <Input value={form.taxNumber} onChange={e => update('taxNumber', e.target.value)} placeholder="e.g. 21AAAAA..." />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Logo URL (Optional)</label>
              <Input value={form.logoUrl} onChange={e => update('logoUrl', e.target.value)} placeholder={config.invoiceLogoPlaceholder} />
              <p className="text-[10px] text-gray-400 mt-1">For best results, use a monochromatic or PNG logo suitable for thermal printers.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 mt-2">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Header Text (Store Name / Greeting)</label>
                <Input value={form.headerText} onChange={e => update('headerText', e.target.value)} placeholder="Konoha Cafe" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Footer Text (Thank You Message)</label>
                <Input value={form.footerText} onChange={e => update('footerText', e.target.value)} placeholder="Please visit us again!" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Terms & Conditions (Small Print)</label>
                <textarea 
                  value={form.terms} 
                  onChange={e => update('terms', e.target.value)} 
                  rows={2}
                  className="w-full text-sm border border-gray-200 rounded-lg p-3 bg-gray-50/50 outline-none focus:border-gray-400 transition-colors"
                  placeholder="Items once sold cannot be returned..."
                />
              </div>
            </div>

            <Button type="submit" disabled={saving} className="w-full gap-2 mt-4">
              <Save size={14} /> {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col items-center p-6 bg-gray-100/50 rounded-2xl border border-gray-200 shadow-inner">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">Real-time Preview</p>
        <div className="transform scale-[0.9] sm:scale-100 origin-top shadow-[0_10px_30px_rgba(0,0,0,0.1)]">
          <Receipt order={mockOrder} invoice={form} />
        </div>
      </div>
    </div>
  );
}
