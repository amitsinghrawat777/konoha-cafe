import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, RefreshCw, MoreHorizontal, GripVertical, Flame, Leaf } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const CATEGORIES = ['starters', 'mains', 'desserts', 'beverages', 'specials', 'combos'];

/* ── Toggle switch ── */
function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${
        checked ? 'bg-green-500' : 'bg-gray-300'
      }`}
    >
      <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-1'
      }`} />
    </button>
  );
}

/* ── Add/Edit dish modal ── */
function DishModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(
    item || { name: '', description: '', price: '', category: 'mains', isVeg: false, isSpicy: false, isFeatured: false, preparationTime: 15, isAvailable: true, tags: '' }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        preparationTime: Number(form.preparationTime),
        tags: typeof form.tags === 'string' ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : form.tags,
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving item');
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key) => setForm(f => ({ ...f, [key]: !f[key] }));

  const allergens = ['Gluten', 'Dairy', 'Nuts', 'Crustaceans', 'Fish', 'Shellfish', 'Eggs', 'Soybeans', 'Mustard', 'Sesame seeds', 'Honey'];
  const [selAllergens, setSelAllergens] = useState([]);

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex shadow-2xl overflow-hidden">
        {/* Left form */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-semibold text-gray-900">{item ? 'Edit dish' : 'Add dish'}</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"><X size={16} /></button>
          </div>

          {/* Photo placeholder */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Dish photo</p>
            <div className="w-40 h-28 bg-gray-100 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors">
              {form.image ? (
                <img src={form.image} alt="dish" className="w-full h-full object-cover rounded-xl" />
              ) : (
                <span className="text-3xl">🍽️</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Dish name</label>
            <input className="input" required value={form.name} placeholder="e.g. Naruto Ramen"
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">
              Description (ingredients)
              <span className="ml-1 text-gray-400 font-normal">{(form.description || '').length} / 1200</span>
            </label>
            <textarea className="input resize-none h-20" value={form.description} placeholder="Mozzarella, tomatoes, pesto, arugula…"
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          {/* Tags / Diet */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Type</p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'isVeg',      label: '🌱 Gluten-free',   colorOn: 'bg-green-100 text-green-700 border-green-300' },
                { key: 'isAvailable', label: '🥛 Lactose free', colorOn: 'bg-blue-100 text-blue-700 border-blue-300' },
                { key: 'isSpicy',    label: '🌶️ Spicy',         colorOn: 'bg-orange-100 text-orange-700 border-orange-300' },
                { key: 'isFeatured', label: '🥦 Vegan',         colorOn: 'bg-emerald-100 text-emerald-700 border-emerald-300' },
              ].map(({ key, label, colorOn }) => (
                <button key={key} type="button" onClick={() => toggle(key)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                    form[key] ? colorOn : 'text-gray-400 border-gray-200 hover:border-gray-300'
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="markNew" className="accent-green-600" />
            <label htmlFor="markNew" className="text-sm text-gray-700">Mark as "new"?</label>
          </div>
          <p className="text-xs text-gray-400 -mt-3">The tag will be displayed on the dish card in the app.</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Serving size</label>
              <input className="input" placeholder="e.g. 280g" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Price (₹)</label>
              <input type="number" className="input" required min="0" value={form.price}
                onChange={e => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Category</label>
              <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => (
                  <option key={c} value={c} className="capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Prep Time (min)</label>
              <input type="number" className="input" min="1" value={form.preparationTime}
                onChange={e => setForm({ ...form, preparationTime: e.target.value })} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? 'Saving…' : item ? 'Save' : 'Add'}
            </button>
          </div>
        </div>

        {/* Right: Allergens + Nutritional value */}
        <div className="w-56 border-l border-[#e5e7e0] overflow-y-auto p-4 space-y-5 bg-gray-50/50 shrink-0">
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-900">Allergens</p>
              <button className="text-gray-400 hover:text-gray-600"><X size={13} /></button>
            </div>
            <div className="space-y-2">
              {allergens.map(a => (
                <label key={a} className="flex items-center gap-2.5 cursor-pointer group">
                  <input type="checkbox"
                    checked={selAllergens.includes(a)}
                    onChange={() => setSelAllergens(prev =>
                      prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]
                    )}
                    className="w-3.5 h-3.5 accent-green-600 rounded"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-gray-900">{a}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-900">Nutritional value</p>
              <button className="text-gray-400 hover:text-gray-600"><X size={13} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[['Value (kcal)', 0], ['Proteins (g)', 0], ['Fats (g)', 0], ['Carbohydrates (g)', 0]].map(([label, val]) => (
                <div key={label}>
                  <p className="text-[10px] text-gray-400 mb-1">{label}</p>
                  <input className="input text-sm" type="number" defaultValue={val} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Menu item row ── */
function MenuItemRow({ item, onEdit, onDelete, onToggle }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-[#f3f4f6] hover:bg-gray-50 transition-colors group">
      {/* Toggle */}
      <Toggle checked={item.isAvailable} onChange={() => onToggle(item._id)} />

      {/* Name */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium text-gray-900">{item.name}</span>
          {item.isVeg   && <Leaf  size={11} className="text-green-500 shrink-0" />}
          {item.isSpicy && <Flame size={11} className="text-orange-400 shrink-0" />}
          {item.isFeatured && (
            <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full ml-1">★ Featured</span>
          )}
        </div>
        {item.description && (
          <p className="text-xs text-gray-400 truncate mt-0.5 max-w-xs">{item.description}</p>
        )}
      </div>

      {/* Price */}
      <span className="text-sm font-semibold text-gray-900 shrink-0">
        ₹ {Number(item.price).toFixed(2)}
      </span>

      {/* Status dropdown */}
      <button
        onClick={() => onToggle(item._id)}
        className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-all shrink-0 ${
          item.isAvailable
            ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
            : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
        }`}
      >
        {item.isAvailable ? 'Available' : 'Out of stock'}
        <span className="text-[10px] opacity-60">▾</span>
      </button>

      {/* Actions */}
      <div className="relative shrink-0">
        <button
          onClick={() => setMenuOpen(v => !v)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
        >
          <MoreHorizontal size={15} />
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7e0] rounded-xl shadow-lg z-10 py-1 w-32">
            <button onClick={() => { onEdit(item); setMenuOpen(false); }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 text-gray-700 flex items-center gap-2">
              <Edit2 size={11} /> Edit
            </button>
            <button onClick={() => { onDelete(item._id); setMenuOpen(false); }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-red-50 text-red-500 flex items-center gap-2">
              <Trash2 size={11} /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Menu() {
  const [items,          setItems]     = useState([]);
  const [loading,        setLoading]   = useState(true);
  const [search,         setSearch]    = useState('');
  const [activeCategory, setActiveCat] = useState('all');
  const [showModal,      setShowModal] = useState(false);
  const [editItem,       setEditItem]  = useState(null);

  const fetchItems = useCallback(async () => {
    try {
      const res = await api.get('/menu');
      setItems(res.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleSave = async (form) => {
    if (editItem) await api.put(`/menu/${editItem._id}`, form);
    else          await api.post('/menu', form);
    fetchItems();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this dish?')) return;
    await api.delete(`/menu/${id}`);
    fetchItems();
    toast.success('Dish deleted');
  };

  const handleToggle = async (id) => {
    await api.patch(`/menu/${id}/toggle`);
    fetchItems();
  };

  const categoryCounts = Object.fromEntries(CATEGORIES.map(c => [c, items.filter(i => i.category === c).length]));

  const filtered = items.filter(item => {
    const matchSearch   = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = activeCategory === 'all' || item.category === activeCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div className="flex gap-0 animate-fade-in rounded-xl border border-[#e5e7e0] bg-white" style={{ minHeight: 'calc(100vh - 120px)' }}>
      {/* Left: Categories panel */}
      <div className="w-52 shrink-0 border-r border-[#e5e7e0] flex flex-col">
        <div className="px-4 py-3.5 border-b border-[#e5e7e0]">
          <h2 className="text-sm font-semibold text-gray-900">
            Categories <span className="text-gray-400 font-normal">({CATEGORIES.length + 1})</span>
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {/* All */}
          <button
            onClick={() => setActiveCat('all')}
            className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${
              activeCategory === 'all' ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <GripVertical size={13} className="text-gray-300 shrink-0" />
            <span className="flex-1 text-left">All items</span>
            <span className="text-xs text-gray-400">{items.length}</span>
          </button>

          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors capitalize group ${
                activeCategory === cat ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <GripVertical size={13} className="text-gray-300 shrink-0" />
              <span className="flex-1 text-left">{cat}</span>
              <span className="text-xs text-gray-400 mr-1">{categoryCounts[cat] || 0}</span>
              <MoreHorizontal size={13} className="text-gray-300 opacity-0 group-hover:opacity-100 shrink-0" />
            </button>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-[#e5e7e0]">
          <button className="flex items-center gap-1.5 text-sm text-green-600 hover:text-green-700 font-medium transition-colors">
            <Plus size={14} /> Add category
          </button>
        </div>
      </div>

      {/* Right: Items list */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#e5e7e0]">
          <div className="relative flex-1 max-w-xs">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-8" placeholder="Search dishes…" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-1 ml-auto">
            <button onClick={fetchItems}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <RefreshCw size={14} />
            </button>
            <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <Edit2 size={14} />
            </button>
            <button onClick={() => { setEditItem(null); setShowModal(true); }}
              className="btn-primary text-sm">
              <Plus size={14} /> Add dish
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p>No dishes found</p>
            </div>
          ) : (
            filtered.map(item => (
              <MenuItemRow key={item._id} item={item}
                onEdit={i => { setEditItem(i); setShowModal(true); }}
                onDelete={handleDelete}
                onToggle={handleToggle}
              />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#e5e7e0] flex justify-end gap-2">
          <button className="btn-secondary">Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </div>

      {showModal && (
        <DishModal item={editItem} onSave={handleSave}
          onClose={() => { setShowModal(false); setEditItem(null); }} />
      )}
    </div>
  );
}
