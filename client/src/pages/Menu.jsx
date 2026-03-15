import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Edit2, Trash2, X, ToggleLeft, ToggleRight, RefreshCw, Flame, Leaf } from "lucide-react";
import api from "../utils/api";

const CATEGORIES = ["starters", "mains", "desserts", "beverages", "specials", "combos"];

function MenuItemModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(
    item || { name: "", description: "", price: "", category: "mains", isVeg: false, isSpicy: false, isFeatured: false, preparationTime: 15, isAvailable: true, tags: "" }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price), preparationTime: Number(form.preparationTime), tags: typeof form.tags === "string" ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : form.tags };
      await onSave(payload);
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving item");
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key) => setForm((f) => ({ ...f, [key]: !f[key] }));

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-slide-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">{item ? "Edit Item" : "Add Menu Item"}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Name *</label>
            <input className="input" required value={form.name} placeholder="e.g. Naruto Ramen"
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Description</label>
            <textarea className="input resize-none h-16" value={form.description} placeholder="Short description..."
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Price (₹) *</label>
              <input type="number" className="input" required min="0" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Category *</label>
              <select className="input" value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-gray-50 capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Prep Time (min)</label>
              <input type="number" className="input" min="1" value={form.preparationTime}
                onChange={(e) => setForm({ ...form, preparationTime: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Image URL</label>
              <input className="input" placeholder="https://..." value={form.image || ""}
                onChange={(e) => setForm({ ...form, image: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Tags (comma-separated)</label>
            <input className="input" placeholder="popular, chef-special" value={Array.isArray(form.tags) ? form.tags.join(", ") : form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { key: "isVeg", label: "Veg", icon: Leaf, onColor: "text-green-400" },
              { key: "isSpicy", label: "Spicy", icon: Flame, onColor: "text-orange-400" },
              { key: "isFeatured", label: "Featured", icon: null, onColor: "text-yellow-400" },
            ].map(({ key, label, icon: Icon, onColor }) => (
              <button key={key} type="button" onClick={() => toggle(key)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border transition-all text-sm ${
                  form[key] ? `${onColor} bg-opacity-10 border-current/30 bg-${onColor.split("-")[1]}-500/10` : "text-gray-400 border-[#e5e7e0]"
                }`}>
                {Icon && <Icon size={13} />}
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? "Saving..." : item ? "Update" : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MenuItemRow({ item, onEdit, onDelete, onToggle }) {
  return (
    <tr className="border-b border-[#e5e7e0] hover:bg-gray-50 transition-colors">
      <td className="table-cell pl-5">
        <div className="flex items-center gap-3">
          {item.image ? (
            <img src={item.image} alt={item.name} className="w-8 h-8 rounded-lg object-cover border border-[#e5e7e0]" />
          ) : (
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 text-lg">🍽️</div>
          )}
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-gray-900 text-sm">{item.name}</span>
              {item.isVeg && <Leaf size={11} className="text-green-400" />}
              {item.isSpicy && <Flame size={11} className="text-orange-400" />}
              {item.isFeatured && <span className="text-[10px] text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-1.5 py-0.5 rounded">★ Featured</span>}
            </div>
            <p className="text-xs text-gray-400 truncate max-w-[200px]">{item.description}</p>
          </div>
        </div>
      </td>
      <td className="table-cell capitalize">{item.category}</td>
      <td className="table-cell font-semibold text-white">₹{item.price}</td>
      <td className="table-cell">{item.preparationTime}m</td>
      <td className="table-cell">{item.totalOrders}</td>
      <td className="table-cell">
        <button onClick={() => onToggle(item._id)}
          className={`flex items-center gap-1.5 text-xs transition-colors ${item.isAvailable ? "text-green-400" : "text-gray-400"}`}>
          {item.isAvailable ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
          {item.isAvailable ? "Available" : "Unavailable"}
        </button>
      </td>
      <td className="table-cell pr-5">
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(item)} className="btn-ghost p-1.5"><Edit2 size={13} /></button>
          <button onClick={() => onDelete(item._id)} className="btn-ghost p-1.5 text-red-400 hover:text-red-300"><Trash2 size={13} /></button>
        </div>
      </td>
    </tr>
  );
}

export default function Menu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const fetchItems = useCallback(async () => {
    try {
      const res = await api.get("/menu");
      setItems(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleSave = async (form) => {
    if (editItem) {
      await api.put(`/menu/${editItem._id}`, form);
    } else {
      await api.post("/menu", form);
    }
    fetchItems();
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this menu item?")) return;
    await api.delete(`/menu/${id}`);
    fetchItems();
  };

  const handleToggle = async (id) => {
    await api.patch(`/menu/${id}/toggle`);
    fetchItems();
  };

  const filtered = items.filter((item) => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "all" || item.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const categoryCounts = Object.fromEntries(CATEGORIES.map((c) => [c, items.filter((i) => i.category === c).length]));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Menu</h1>
          <p className="text-gray-400 text-sm mt-0.5">{items.length} items total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchItems} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => { setEditItem(null); setShowModal(true); }} className="btn-primary">
            <Plus size={14} />Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setCategoryFilter("all")}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${categoryFilter === "all" ? "bg-green-100 text-green-700 border-green-200" : "text-gray-500 border-[#e5e7e0]"}`}>
            All ({items.length})
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCategoryFilter(c)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all capitalize ${categoryFilter === c ? "bg-green-100 text-green-700 border-green-200" : "text-gray-500 border-[#e5e7e0]"}`}>
              {c} ({categoryCounts[c]})
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-8 w-48" placeholder="Search menu..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40"><div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e5e7e0]">
                  {["Name", "Category", "Price", "Prep", "Orders", "Status", "Actions"].map((h) => (
                    <th key={h} className="table-header px-5 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center text-gray-500 text-sm py-8">No items found</td></tr>
                ) : (
                  filtered.map((item) => (
                    <MenuItemRow key={item._id} item={item}
                      onEdit={(i) => { setEditItem(i); setShowModal(true); }}
                      onDelete={handleDelete} onToggle={handleToggle} />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <MenuItemModal item={editItem} onSave={handleSave}
          onClose={() => { setShowModal(false); setEditItem(null); }} />
      )}
    </div>
  );
}
