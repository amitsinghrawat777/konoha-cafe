import { useState, useEffect } from 'react';
import { X, Search, Plus, Minus, UserCheck, ShoppingBag, UtensilsCrossed, Check, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function NewOrderModal({ onSave, onClose, initialTableId = '', initialTableNumber = 0, existingOrder = null }) {
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  
  // Form state
  // Extension mode: editing a paid or partial order
  const isExtensionMode = !!(existingOrder && (existingOrder.paymentStatus === 'paid' || existingOrder.paymentStatus === 'partial'));
  
  // In extension mode, track which items are new (not yet on the server order)
  const existingItemIds = isExtensionMode
    ? new Set((existingOrder.items || []).map(i => i.menuItemId?.toString() || i._id?.toString()))
    : new Set();

  const [orderType, setOrderType] = useState(existingOrder?.orderType || 'dine-in');
  const [form, setForm] = useState({ 
    tableId: existingOrder?.tableId || initialTableId, 
    tableNumber: existingOrder?.tableNumber || initialTableNumber, 
    items: existingOrder?.items || [], 
    notes: existingOrder?.notes || '', 
    customerPhone: existingOrder?.clientId?.phone || '', 
    customerName: existingOrder?.clientId?.name || '' 
  });
  
  const [newItems, setNewItems] = useState([]); // Only for extension mode
  
  // UI state
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [search, setSearch] = useState('');
  const [autoFilled, setAutoFilled] = useState(!!existingOrder?.clientId);
  
  // Accordion Step: 1 = Setup, 2 = Menu, 3 = Checkout
  const [activeStep, setActiveStep] = useState(existingOrder ? 2 : (initialTableId ? 2 : 1));
  const [taxRate, setTaxRate] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get('/tables'), 
      api.get('/menu?isAvailable=true'),
      api.get('/restaurant')
    ]).then(([t, m, r]) => {
      // Keep all tables for visualization, but sorted by number
      setTables(t.data.data.sort((a,b) => (a.number ?? a.tableNumber) - (b.number ?? b.tableNumber)));
      setMenuItems(m.data.data);
      if (r.data.data && r.data.data.taxRate !== undefined) {
        setTaxRate(r.data.data.taxRate);
      }
    });
  }, []);

  // Auto-fill logic when phone number hits 10 digits
  useEffect(() => {
    if (form.customerPhone.length === 10) {
      api.get(`/clients?search=${form.customerPhone}`)
        .then(res => {
          const client = res.data.data.find(c => c.phone === form.customerPhone);
          if (client) {
            setForm(prev => ({ ...prev, customerName: client.name }));
            setAutoFilled(true);
            toast.success(`Welcome back, ${client.name}!`);
          } else {
            setAutoFilled(false);
          }
        })
        .catch(err => console.error('Failed to fetch client for autofill:', err));
    } else {
      setAutoFilled(false);
    }
  }, [form.customerPhone]);

  const addItem = (item) => {
    if (isExtensionMode) {
      // In extension mode: only track new items separately
      setNewItems(prev => {
        const ex = prev.find(i => i.menuItemId === item._id);
        if (ex) return prev.map(i => i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i);
        return [...prev, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1, isPaid: false }];
      });
      return;
    }
    setForm(prev => {
      const ex = prev.items.find(i => i.menuItemId === item._id);
      if (ex) return { ...prev, items: prev.items.map(i => i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i) };
      return { ...prev, items: [...prev.items, { menuItemId: item._id, name: item.name, price: item.price, quantity: 1 }] };
    });
  };

  const removeItem = (id) => {
    if (isExtensionMode) {
      setNewItems(prev => prev.filter(i => i.menuItemId !== id));
      return;
    }
    setForm(prev => ({ ...prev, items: prev.items.filter(i => i.menuItemId !== id) }));
  };
  
  const updateQty = (id, qty) => {
    if (isExtensionMode) {
      if (qty < 1) { setNewItems(prev => prev.filter(i => i.menuItemId !== id)); return; }
      setNewItems(prev => prev.map(i => i.menuItemId === id ? { ...i, quantity: qty } : i));
      return;
    }
    if (qty < 1) { removeItem(id); return; }
    setForm(prev => ({ ...prev, items: prev.items.map(i => i.menuItemId === id ? { ...i, quantity: qty } : i) }));
  };

  // In extension mode, totals are computed only on new items
  const activeItems = isExtensionMode ? newItems : form.items;
  const cartTotal = activeItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const taxPct = taxRate / 100;
  
  const total = cartTotal;
  const tax = Math.round(total * taxPct * 100) / 100;
  const subtotal = total - tax;

  const handleStep1Complete = () => {
    if (orderType === 'dine-in' && !form.tableId) {
      toast.error('Please select a table for Dine-In');
      return;
    }
    setActiveStep(2);
  };

  const handleStep2Complete = () => {
    if (form.items.length === 0) {
      toast.error('Please add items to the cart');
      return;
    }
    setActiveStep(3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isExtensionMode) {
      if (newItems.length === 0) { toast.error('Please add at least one new item'); return; }
      setSaving(true);
      try {
        await api.post(`/orders/${existingOrder._id}/items`, { items: newItems });
        toast.success(`${newItems.length} item(s) added — customer will be charged ₹${total.toFixed(0)} extra`);
        onClose();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to add items');
      } finally { setSaving(false); }
      return;
    }

    if (orderType === 'dine-in' && !form.tableId) { toast.error('Please select a table'); return; }
    if (!form.items.length) { toast.error('Please add at least one item'); return; }
    
    setSaving(true);
    try { 
      await onSave({ ...form, orderType }); 
      onClose(); 
    }
    catch (err) { toast.error(err.response?.data?.message || 'Error occurred while saving'); }
    finally { setSaving(false); }
  };

  const handleCancelOrder = async () => {
    if (existingOrder && existingOrder.status !== 'cancelled') {
      if (!window.confirm("Are you absolutely sure you want to cancel this entire order? This completely refunds items and frees the table.")) return;
      setCancelling(true);
      try {
        await onSave({ ...form, orderType, status: 'cancelled' });
        onClose();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Error occurred while cancelling');
      } finally {
        setCancelling(false);
      }
    } else {
      onClose();
    }
  };

  const filtered = menuItems.filter(m => m.name.toLowerCase().includes(search.toLowerCase()));
  const categories = [...new Set(filtered.map(m => m.category))];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 lg:p-6 overflow-hidden">
      <div className="bg-[#f8f9fa] rounded-[24px] w-full max-w-5xl max-h-[96vh] flex flex-col shadow-2xl animate-scale-in relative">
        
        {/* Sticky Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#e5e7e0] rounded-t-[24px] shrink-0 z-20 sticky top-0">
          <div>
            <h2 className="text-xl font-black text-gray-900 tracking-tight">
              {isExtensionMode ? 'Add Items to Order' : (existingOrder ? 'Edit Order' : 'Create Order')}
            </h2>
            <p className="text-sm font-medium text-gray-500 mt-0.5">
              {isExtensionMode
                ? <span className="text-amber-600 font-bold">🚧 Extension — Original order already paid</span>
                : orderType === 'takeaway' ? '🛍️ Pack & Go (Takeaway)' : form.tableNumber ? `🍽️ Dine-In · Table ${form.tableNumber}` : '🍽️ Dine-In'
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            {existingOrder && existingOrder.status !== 'cancelled' && (
              <button 
                onClick={handleCancelOrder}
                disabled={cancelling || saving}
                className="px-3.5 py-2 bg-red-50 text-red-600 hover:bg-red-100 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-sm active:scale-95 border border-red-200"
              >
                {cancelling ? <Loader2 size={14} className="animate-spin" /> : 'Cancel Order'}
              </button>
            )}
            <button onClick={onClose} className="p-2.5 bg-gray-100 hover:bg-red-50 hover:text-red-500 rounded-full text-gray-400 transition-colors shadow-sm active:scale-95">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Container for Accordions */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4">
          
          {/* ═════════ STEP 1: ORDER TYPE & TABLE ═════════ */}
          <div className={`bg-white rounded-2xl border transition-all duration-300 ${
            activeStep === 1 ? 'border-green-400 shadow-lg ring-4 ring-green-50' : 'border-[#e5e7e0] shadow-sm hover:border-gray-300'
          }`}>
            {/* Accordion Header */}
            <button 
              onClick={() => setActiveStep(1)}
              className="w-full flex items-center justify-between px-6 py-4 text-left cursor-pointer outline-none rounded-2xl"
            >
              <div className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  activeStep === 1 ? 'bg-green-600 text-white' : activeStep > 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                }`}>
                  {activeStep > 1 ? <Check size={16} /> : '1'}
                </div>
                <div>
                  <h3 className={`text-base font-bold ${activeStep === 1 ? 'text-gray-900' : 'text-gray-600'}`}>Order Setup</h3>
                  {activeStep > 1 && (
                    <p className="text-xs font-semibold text-green-600 mt-0.5 uppercase tracking-wide">
                      {orderType === 'takeaway' ? 'Pack & Go' : `Table ${form.tableNumber}`} Selected
                    </p>
                  )}
                </div>
              </div>
              <span className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                {activeStep > 1 ? 'Edit' : ''}
              </span>
            </button>

            {/* Accordion Body */}
            {activeStep === 1 && (
              <div className="px-6 pb-6 pt-2 animate-fade-in border-t border-gray-50 mt-2">
                <div className="flex bg-gray-100 p-1.5 rounded-xl w-max mb-6">
                  <button 
                    onClick={() => setOrderType('dine-in')}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
                      orderType === 'dine-in' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <UtensilsCrossed size={16} /> Dine-in
                  </button>
                  <button 
                    onClick={() => {
                      setOrderType('takeaway');
                      setForm(p => ({ ...p, tableId: '', tableNumber: 0 }));
                    }}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
                      orderType === 'takeaway' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ShoppingBag size={16} /> Pack & Go
                  </button>
                </div>

                {orderType === 'dine-in' && (
                  <div className="mb-6">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Select a Free Table</p>
                    {tables.length === 0 ? (
                      <div className="bg-red-50 text-red-600 border border-red-100 p-4 rounded-xl text-sm font-medium">
                        No free tables available right now. Please select Pack & Go.
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                        {tables.map(t => {
                          const isFree = t.status === 'free';
                          const isOccupied = t.status === 'occupied';
                          const isReserved = t.status === 'reserved';
                          const isBooked = t.status === 'booked';
                          
                          // Cannot select if not free (unless it's the already selected existing table)
                          const isClickable = isFree || form.tableId === t._id;
                          
                          // Dynamic Styling Matrix
                          let baseStyles = 'border-gray-200 bg-white text-gray-600 hover:border-green-300 hover:bg-green-50';
                          let iconColor = 'text-green-500';
                          
                          if (form.tableId === t._id) {
                            baseStyles = 'border-green-700 bg-green-700 text-white shadow-md ring-2 ring-green-200 ring-offset-1';
                            iconColor = 'text-white';
                          } else if (isOccupied) {
                            baseStyles = 'border-orange-200 bg-orange-50 text-orange-400 opacity-70 cursor-not-allowed';
                            iconColor = 'text-orange-400';
                          } else if (isReserved) {
                            baseStyles = 'border-purple-200 bg-purple-50 text-purple-400 opacity-70 cursor-not-allowed';
                            iconColor = 'text-purple-400';
                          } else if (isBooked) {
                            baseStyles = 'border-blue-200 bg-blue-50 text-blue-400 opacity-70 cursor-not-allowed';
                            iconColor = 'text-blue-400';
                          } else if (isFree) {
                            baseStyles = 'border-green-200 bg-green-50 text-green-700 hover:border-green-500 hover:bg-green-100 hover:text-green-800 shadow-sm cursor-pointer active:scale-95';
                            iconColor = 'text-green-600';
                          }

                          return (
                            <button 
                              key={t._id} 
                              disabled={!isClickable}
                              onClick={() => setForm(p => ({ ...p, tableId: t._id, tableNumber: t.number ?? t.tableNumber }))}
                              className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${baseStyles}`}
                            >
                              <UtensilsCrossed size={18} className={`mb-1.5 ${iconColor}`} />
                              <span className="text-sm font-bold tracking-tight">{t.name || `Table ${t.number ?? t.tableNumber}`}</span>
                              {!isFree && form.tableId !== t._id && (
                                <span className="text-[9px] font-black uppercase mt-1 opacity-80">{t.status}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <button 
                  onClick={handleStep1Complete}
                  className="bg-gray-900 hover:bg-black text-white px-8 py-3 rounded-xl text-sm font-bold shadow-md active:scale-95 transition-all flex items-center gap-2"
                >
                  Continue to Menu
                </button>
              </div>
            )}
          </div>

          {/* ═════════ STEP 2: SELECT MENU ITEMS ═════════ */}
          <div className={`bg-white rounded-2xl border transition-all duration-300 ${
            activeStep === 2 ? 'border-green-400 shadow-lg ring-4 ring-green-50' : 'border-[#e5e7e0] shadow-sm'
          } ${activeStep < 2 ? 'opacity-60 grayscale pointer-events-none' : ''}`}>
            {/* Accordion Header */}
            <button 
              onClick={() => { if (activeStep > 2) setActiveStep(2); }}
              disabled={activeStep < 2}
              className="w-full flex items-center justify-between px-6 py-4 text-left cursor-pointer outline-none rounded-2xl disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  activeStep === 2 ? 'bg-green-600 text-white' : activeStep > 2 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                }`}>
                  {activeStep > 2 ? <Check size={16} /> : '2'}
                </div>
                <div>
                  <h3 className={`text-base font-bold ${activeStep === 2 ? 'text-gray-900' : 'text-gray-600'}`}>Menu & Cart</h3>
                  {activeStep > 2 && (
                    <p className="text-xs font-semibold text-green-600 mt-0.5 uppercase tracking-wide">
                      {form.items.length} Items Selected (₹{total.toFixed(0)})
                    </p>
                  )}
                </div>
              </div>
              <span className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                {activeStep > 2 ? 'Edit' : ''}
              </span>
            </button>

            {/* Accordion Body */}
            {activeStep === 2 && (
              <div className="flex flex-col lg:flex-row border-t border-gray-100 mt-2 h-[500px] animate-fade-in relative z-0">
                
                {/* Left: Menu Grid */}
                <div className="flex-[3] flex flex-col border-r border-[#e5e7e0] bg-gray-50/50">
                  <div className="px-5 py-3 border-b border-[#e5e7e0] bg-white">
                    <div className="relative">
                      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input 
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-100 border-none rounded-xl outline-none focus:ring-2 focus:ring-green-400 transition-shadow" 
                        placeholder="Search for delicious dishes..." 
                        value={search} 
                        onChange={e => setSearch(e.target.value)} 
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
                    {categories.map(cat => {
                      const catItems = filtered.filter(m => m.category === cat);
                      if (catItems.length === 0) return null;
                      return (
                        <div key={cat}>
                          <h3 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3 px-1">{cat}</h3>
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                            {catItems.map(item => {
                              const inCart = form.items.find(i => i.menuItemId === item._id);
                              return (
                                <button 
                                  key={item._id} 
                                  onClick={() => addItem(item)}
                                  className="flex flex-col text-left bg-white p-3.5 rounded-xl border border-[#e5e7e0] hover:border-green-400 hover:shadow-md transition-all group relative overflow-hidden"
                                >
                                  <div className="flex items-start justify-between w-full mb-3">
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`} />
                                    <span className="text-sm font-bold text-gray-900 group-hover:text-green-600 transition-colors">₹{item.price}</span>
                                  </div>
                                  <h4 className="text-[13px] font-black text-gray-800 leading-tight flex-1">{item.name}</h4>
                                  
                                  {/* Badge */}
                                  {inCart && (
                                    <div className="absolute top-0 right-0 py-1 pl-2.5 pr-3 bg-green-100 rounded-bl-xl border-b border-l border-green-200">
                                      <span className="text-[10px] font-black text-green-700">{inCart.quantity} in cart</span>
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Cart inside Step 2 */}
                <div className="w-full lg:w-[360px] flex flex-col bg-white shrink-0">
                  <div className="px-5 py-4 border-b border-[#e5e7e0] bg-gray-50/50">
                    <h3 className="text-sm font-black text-gray-900">Your Cart</h3>
                  </div>
                  
                <div className="flex-1 overflow-y-auto px-5 py-2">
                    {/* In extension mode: show existing (paid) items greyed, then new items */}
                    {isExtensionMode && form.items.length > 0 && (
                      <div className="mb-3 pb-3 border-b border-gray-200">
                        <p className="text-[10px] font-black text-gray-400 uppercase mb-2">Already ordered (paid)</p>
                        <div className="space-y-2 opacity-50 pointer-events-none">
                          {form.items.map(item => (
                            <div key={item.menuItemId || item._id} className="flex justify-between text-sm">
                              <span className="text-gray-600">{item.quantity}× {item.name}</span>
                              <span className="text-gray-500 line-through">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {isExtensionMode && newItems.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 opacity-50">
                        <ShoppingBag size={40} />
                        <p className="text-sm font-bold">Add new items below</p>
                      </div>
                    )}
                    {isExtensionMode && newItems.length > 0 && (
                      <div className="space-y-4 py-2">
                        <p className="text-[10px] font-black text-amber-600 uppercase">New items (unpaid)</p>
                        {newItems.map(item => (
                          <div key={item.menuItemId} className="flex gap-3 border-l-2 border-amber-400 pl-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-gray-800 leading-tight">{item.name}</p>
                              <p className="text-[11px] text-amber-600 font-bold mt-0.5">₹{item.price * item.quantity}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                              <button onClick={() => updateQty(item.menuItemId, item.quantity - 1)} className="w-6 h-6 bg-white rounded shadow-sm text-gray-600 hover:text-red-500 flex items-center justify-center transition-colors"><Minus size={12} /></button>
                              <span className="text-sm font-bold text-gray-900 w-4 text-center">{item.quantity}</span>
                              <button onClick={() => updateQty(item.menuItemId, item.quantity + 1)} className="w-6 h-6 bg-white rounded shadow-sm text-gray-600 hover:text-green-600 flex items-center justify-center transition-colors"><Plus size={12} /></button>
                            </div>
                            <button onClick={() => removeItem(item.menuItemId)} className="text-gray-300 hover:text-red-500 p-1 flex items-center justify-center transition-colors"><X size={14} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    {!isExtensionMode && (
                    <>{form.items.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 opacity-50">
                        <ShoppingBag size={40} />
                        <p className="text-sm font-bold">Cart is empty</p>
                      </div>
                    ) : (
                      <div className="space-y-4 py-3">
                        {form.items.map(item => (
                          <div key={item.menuItemId} className="flex gap-3 group">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-gray-800 leading-tight">{item.name}</p>
                              <p className="text-[11px] text-gray-500 font-bold mt-0.5">₹{item.price * item.quantity}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                              <button onClick={() => updateQty(item.menuItemId, item.quantity - 1)} className="w-6 h-6 bg-white rounded shadow-sm text-gray-600 hover:text-red-500 flex items-center justify-center transition-colors"><Minus size={12} /></button>
                              <span className="text-sm font-bold text-gray-900 w-4 text-center">{item.quantity}</span>
                              <button onClick={() => updateQty(item.menuItemId, item.quantity + 1)} className="w-6 h-6 bg-white rounded shadow-sm text-gray-600 hover:text-green-600 flex items-center justify-center transition-colors"><Plus size={12} /></button>
                            </div>
                            <button onClick={() => removeItem(item.menuItemId)} className="text-gray-300 hover:text-red-500 p-1 flex items-center justify-center transition-colors"><X size={14} /></button>
                          </div>
                        ))}
                      </div>
                    )}</>
                    )}
                  </div>
                  
                  <div className="p-4 border-t border-[#e5e7e0] bg-white shrink-0">
                    <button 
                      onClick={handleStep2Complete}
                      disabled={isExtensionMode ? newItems.length === 0 : form.items.length === 0}
                      className="w-full bg-gray-900 hover:bg-black text-white px-4 py-3.5 rounded-xl text-sm font-bold shadow-md active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-between"
                    >
                      <span>{isExtensionMode ? 'Review extension' : 'Proceed to Info'}</span>
                      <span>₹{total.toFixed(2)} &rarr;</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ═════════ STEP 3: CUSTOMER DETAILS & CHECKOUT ═════════ */}
          <div className={`bg-white rounded-2xl border transition-all duration-300 ${
            activeStep === 3 ? 'border-green-400 shadow-lg ring-4 ring-green-50' : 'border-[#e5e7e0] shadow-sm'
          } ${activeStep < 3 ? 'opacity-60 grayscale pointer-events-none' : ''}`}>
            {/* Accordion Header */}
            <button 
              onClick={() => { if (activeStep > 3) setActiveStep(3); }}
              disabled={activeStep < 3}
              className="w-full flex items-center justify-between px-6 py-4 text-left cursor-pointer outline-none rounded-2xl disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  activeStep === 3 ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-400'
                }`}>
                  3
                </div>
                <div>
                  <h3 className={`text-base font-bold ${activeStep === 3 ? 'text-gray-900' : 'text-gray-600'}`}>Customer Details & Checkout</h3>
                </div>
              </div>
            </button>

            {/* Accordion Body */}
            {activeStep === 3 && (
              <div className="px-6 pb-6 pt-2 animate-fade-in border-t border-gray-50 flex flex-col lg:flex-row gap-8">
                
                {/* Contact Form */}
                <div className="flex-1 space-y-5">
                  <div className="bg-blue-50/50 border border-blue-100 p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-black text-blue-800 uppercase tracking-widest flex items-center gap-1.5">
                        <UserCheck size={14} className="text-blue-600"/> Customer Info
                      </p>
                      {autoFilled && <span className="bg-blue-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">Auto-Filled</span>}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Mobile Number</label>
                        <input 
                          className={`w-full text-sm font-semibold bg-white border-2 rounded-xl px-4 py-3 outline-none transition-all ${
                            form.customerPhone.length === 10 ? 'border-blue-400 focus:ring-4 ring-blue-50' : 'border-gray-200 focus:border-blue-400 focus:ring-4 ring-blue-50'
                          }`}
                          placeholder="e.g. 9876543210" 
                          value={form.customerPhone} 
                          onChange={e => setForm({ ...form, customerPhone: e.target.value })} 
                          maxLength={10} 
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Full Name</label>
                        <input 
                          className={`w-full text-sm font-semibold bg-white border-2 rounded-xl px-4 py-3 outline-none transition-all ${
                            autoFilled ? 'border-blue-300 text-blue-900 bg-blue-50' : 'border-gray-200 focus:border-blue-400 focus:ring-4 ring-blue-50'
                          }`}
                          placeholder="Optional" 
                          value={form.customerName} 
                          onChange={e => setForm({ ...form, customerName: e.target.value })} 
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Order Notes (Optional)</label>
                    <textarea 
                      className="w-full text-sm font-semibold bg-white border-2 border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-gray-400 transition-colors resize-none h-20"
                      placeholder="e.g. Less spicy, extra onions..." 
                      value={form.notes} 
                      onChange={e => setForm({ ...form, notes: e.target.value })} 
                    />
                  </div>
                </div>

                {/* Final Checkout Totals */}
                <div className="w-full lg:w-[320px] shrink-0 bg-gray-50 rounded-2xl p-5 border border-gray-100 flex flex-col justify-between">
                  <div className="space-y-3 mb-6">
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Summary</h3>
                    <div className="flex justify-between text-sm font-bold text-gray-600">
                      <span>Subtotal</span>
                      <span className="text-gray-900">₹{subtotal.toFixed(2)}</span>
                    </div>
                    {taxRate > 0 && (
                      <div className="flex justify-between text-sm font-bold text-gray-600">
                        <span>GST ({taxRate}%)</span>
                        <span className="text-gray-900">₹{tax.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="pt-4 border-t-2 border-dashed border-gray-200">
                    <div className="flex justify-between items-center text-xl font-black text-gray-900 mb-5">
                      <span>Grand Total</span>
                      <span className="text-green-600">₹{total.toFixed(2)}</span>
                    </div>
                    {isExtensionMode ? (
                       <>
                         <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm mb-4">
                           <p className="text-amber-800 font-bold text-xs uppercase mb-2">Extension Summary</p>
                           <div className="text-gray-500 line-through text-xs mb-1">Original paid: ₹{(existingOrder.paidAmount || existingOrder.total || 0).toFixed(0)}</div>
                           <div className="text-amber-800 font-bold">New items: ₹{total.toFixed(2)}</div>
                           <div className="text-xs text-amber-600 mt-2">Customer will be prompted to pay this amount on their QR app.</div>
                         </div>
                         <button onClick={handleSubmit} disabled={saving || newItems.length === 0}
                           className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black text-base py-4 rounded-xl shadow-lg active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 flex justify-center items-center gap-2">
                           {saving ? <div className="w-5 h-5 border-2 border-white/70 border-t-transparent rounded-full animate-spin" /> : <>{`Append ${newItems.length} Item(s)`} <Check size={18} /></>}
                         </button>
                       </>
                     ) : (
                     <button
                       onClick={handleSubmit}
                       disabled={saving || cancelling}
                       className="w-full bg-green-600 hover:bg-green-700 text-white font-black text-base py-4 rounded-xl shadow-lg shadow-green-600/30 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 flex justify-center items-center gap-2"
                     >
                       {saving ? (
                         <div className="w-5 h-5 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                       ) : (
                         <>{existingOrder ? 'Save Changes' : 'Place Order Now'} <Check size={18} /></>
                       )}
                     </button>
                     )}

                     {existingOrder && existingOrder.status !== 'cancelled' ? (
                       <button 
                         onClick={handleCancelOrder}
                         disabled={saving || cancelling}
                         className="w-full mt-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold text-sm py-3 rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex justify-center items-center gap-2"
                       >
                          {cancelling ? <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" /> : 'Cancel Entire Order'}
                       </button>
                     ) : (
                       <button 
                         onClick={handleCancelOrder}
                         className="w-full mt-3 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-sm py-3 rounded-xl transition-all shadow-sm active:scale-95 flex justify-center items-center"
                       >
                          Discard Draft
                       </button>
                     )}
                   </div>
                 </div>

               </div>
             )}
           </div>

         </div>
       </div>
     </div>
   );
}
