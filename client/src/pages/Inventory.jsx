import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Plus, Search, Trash2, Edit2, Package, AlertTriangle, History, Minus, Check, X, Settings, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Modal from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

// Unit conversion: maps base unit → available sub-units with their conversion factors
const UNIT_CONVERSIONS = {
  kg:  [{ label: 'kg', factor: 1 }, { label: 'g', factor: 0.001 }],
  g:   [{ label: 'g', factor: 1 }, { label: 'kg', factor: 1000 }],
  L:   [{ label: 'L', factor: 1 }, { label: 'mL', factor: 0.001 }],
  mL:  [{ label: 'mL', factor: 1 }, { label: 'L', factor: 1000 }],
  pcs: [{ label: 'pcs', factor: 1 }],
  box: [{ label: 'box', factor: 1 }, { label: 'pcs', factor: 1 }],
};

const getUnitOptions = (baseUnit) => {
  return UNIT_CONVERSIONS[baseUnit] || [{ label: baseUnit, factor: 1 }];
};

const convertToBase = (value, selectedUnit, baseUnit) => {
  const options = getUnitOptions(baseUnit);
  const opt = options.find(o => o.label === selectedUnit);
  return opt ? value * opt.factor : value;
};

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentLogs, setCurrentLogs] = useState([]);
  const [currentItem, setCurrentItem] = useState(null);
  const [formData, setFormData] = useState({
    name: '', category: '', quantity: '', unit: '', minStock: '', price: '', supplier: '',
    type: 'non-perishable', storageZone: 'Store Room', foodType: 'n/a'
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  // Category state
  const [categories, setCategories] = useState([]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Global logs & Low Stock modals
  const [isGlobalLogsOpen, setIsGlobalLogsOpen] = useState(false);
  const [globalLogs, setGlobalLogs] = useState([]);
  const [isLowStockOpen, setIsLowStockOpen] = useState(false);

  // Category settings modal state
  const [isCategorySettingsOpen, setIsCategorySettingsOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [settingsNewCatName, setSettingsNewCatName] = useState('');

  // Custom adjust modal state
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState('add');
  const [adjustUnit, setAdjustUnit] = useState('');

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/inventory`);
      setItems(res.data);
    } catch (error) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API_URL}/categories`);
      setCategories(res.data);
    } catch (error) {
      toast.error('Failed to load categories');
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  // --- Image handler ---
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // --- Category handlers (for Add Item modal) ---
  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      const res = await axios.post(`${API_URL}/categories`, { name: trimmed });
      toast.success('Category added');
      await fetchCategories();
      setFormData({ ...formData, category: res.data.name });
      setNewCategoryName('');
      setIsAddingCategory(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add category');
    }
  };

  // --- Category settings handlers ---
  const handleSettingsAddCategory = async () => {
    const trimmed = settingsNewCatName.trim();
    if (!trimmed) return;
    try {
      await axios.post(`${API_URL}/categories`, { name: trimmed });
      toast.success('Category created');
      setSettingsNewCatName('');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create category');
    }
  };

  const handleUpdateCategory = async (id) => {
    const trimmed = editingCategoryName.trim();
    if (!trimmed) return;
    try {
      await axios.put(`${API_URL}/categories/${id}`, { name: trimmed });
      toast.success('Category updated');
      setEditingCategoryId(null);
      setEditingCategoryName('');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"? Items using this category won't be affected.`)) return;
    try {
      await axios.delete(`${API_URL}/categories/${id}`);
      toast.success('Category deleted');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete category');
    }
  };

  // --- Inventory handlers ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key !== 'image' && key !== '_id' && key !== '__v' && key !== 'createdAt' && key !== 'updatedAt' && key !== 'lastRestocked') {
          fd.append(key, value);
        }
      });
      if (imageFile) {
        fd.append('image', imageFile);
      } else if (formData.image && typeof formData.image === 'string') {
        fd.append('image', formData.image);
      }

      if (currentItem) {
        await axios.put(`${API_URL}/inventory/${currentItem._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Item updated');
      } else {
        await axios.post(`${API_URL}/inventory`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Item added');
      }
      setIsModalOpen(false);
      setCurrentItem(null);
      setFormData({ name: '', category: '', quantity: '', unit: '', minStock: '', price: '', supplier: '', type: 'non-perishable', storageZone: 'Store Room', foodType: 'n/a' });
      setImageFile(null);
      setImagePreview(null);
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomAdjust = async () => {
    const qty = parseFloat(adjustQty);
    if (!qty || qty <= 0) {
      toast.error('Enter a valid quantity');
      return;
    }
    // Convert to base unit
    const convertedQty = convertToBase(qty, adjustUnit, adjustItem.unit);
    try {
      await axios.post(`${API_URL}/inventory/${adjustItem._id}/adjust`, { type: adjustType, quantity: convertedQty });
      const displayText = adjustUnit !== adjustItem.unit
        ? `${qty} ${adjustUnit} (${convertedQty} ${adjustItem.unit})`
        : `${qty} ${adjustItem.unit}`;
      toast.success(`Stock ${adjustType === 'add' ? 'added' : 'removed'}: ${displayText}`);
      setIsAdjustOpen(false);
      setAdjustItem(null);
      setAdjustQty('');
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Adjustment failed');
    }
  };

  const openAdjustModal = (item, type) => {
    setAdjustItem(item);
    setAdjustType(type);
    setAdjustQty('');
    setAdjustUnit(item.unit); // default to the item's base unit
    setIsAdjustOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await axios.delete(`${API_URL}/inventory/${id}`);
      toast.success('Item deleted');
      fetchItems();
    } catch (error) {
      toast.error('Failed to delete item');
    }
  };

  const openEdit = (item) => {
    setCurrentItem(item);
    setFormData(item);
    setIsAddingCategory(false);
    setNewCategoryName('');
    setImageFile(null);
    setImagePreview(item.image ? (item.image.startsWith('http') ? item.image : `${SERVER_URL}${item.image}`) : null);
    setIsModalOpen(true);
  };

  const openProfile = async (item) => {
    setCurrentItem(item);
    setIsProfileOpen(true);
    setCurrentLogs([]);
    try {
      const res = await axios.get(`${API_URL}/inventory/${item._id}/logs`);
      setCurrentLogs(res.data);
    } catch (error) {
      toast.error('Failed to load history');
    }
  };

  const openGlobalLogs = async () => {
    setIsGlobalLogsOpen(true);
    setGlobalLogs([]);
    try {
      const res = await axios.get(`${API_URL}/inventory/logs/all`);
      setGlobalLogs(res.data);
    } catch (error) {
      toast.error('Failed to load global history');
    }
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    
    let matchesTab = false;
    if (activeTab === 'all') matchesTab = true;
    else if (activeTab === 'low-stock') matchesTab = item.quantity <= (item.minStock ?? 0) && item.minStock > 0;
    else matchesTab = item.type === activeTab;
    
    return matchesSearch && matchesTab;
  }).sort((a, b) => {
    const aLow = a.quantity <= (a.minStock ?? 0) && a.minStock > 0;
    const bLow = b.quantity <= (b.minStock ?? 0) && b.minStock > 0;
    if (aLow && !bLow) return -1;
    if (!aLow && bLow) return 1;
    return 0;
  });

  const lowStockItems = items.filter(it => it.quantity <= (it.minStock ?? 0) && it.minStock > 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground">Manage stock, suppliers, and costs.</p>
        </div>
        <div className="flex items-center gap-2">
          {lowStockItems.length > 0 && (
            <Button variant="destructive" onClick={() => setIsLowStockOpen(true)} className="animate-pulse shadow-sm">
              <AlertTriangle className="mr-2 h-4 w-4" /> {lowStockItems.length} Low Stock
            </Button>
          )}
          <Button variant="outline" onClick={openGlobalLogs} className="bg-gray-50 border-gray-200">
            <History className="mr-2 h-4 w-4" /> Global Logs
          </Button>
          <Button variant="outline" onClick={() => setIsCategorySettingsOpen(true)}>
            <Settings className="mr-2 h-4 w-4" /> Categories
          </Button>
          <Button onClick={() => { setCurrentItem(null); setFormData({ type: 'non-perishable', storageZone: 'Store Room', foodType: 'n/a' }); setIsAddingCategory(false); setNewCategoryName(''); setImageFile(null); setImagePreview(null); setIsModalOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex bg-muted p-1 rounded-lg bg-gray-100 flex-wrap gap-1">
          {['all', 'perishable', 'non-perishable', 'low-stock'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                activeTab === tab
                  ? 'bg-white text-black shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              } capitalize`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-sm w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search inventory..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── Card Grid ── */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No items found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item._id}
              onClick={() => openProfile(item)}
              className="group rounded-xl border bg-white shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
            >
              {/* Image */}
              <div className="relative h-40 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center overflow-hidden">
                {item.image ? (
                  <img
                    src={item.image.startsWith('http') ? item.image : `${SERVER_URL}${item.image}`}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="h-12 w-12 text-gray-300" />
                )}
                {/* Top-Left Badges (Veg/NonVeg + Low Stock) */}
                <div className="absolute top-2 left-2 flex flex-col gap-1.5 z-10">
                  {/* Veg / Non-Veg Indicator */}
                  {item.foodType && item.foodType !== 'n/a' && (
                    <div className={`w-5 h-5 bg-white/90 backdrop-blur-sm rounded-sm border flex items-center justify-center p-[3px] shadow-sm ${item.foodType === 'veg' ? 'border-green-600' : 'border-red-600'}`} title={item.foodType === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}>
                      <div className={`w-full h-full rounded-full ${item.foodType === 'veg' ? 'bg-green-600' : 'bg-red-600'}`} />
                    </div>
                  )}
                  {/* Low stock warning */}
                  {item.quantity <= item.minStock && (
                    <Badge variant="destructive" className="text-[10px] flex items-center gap-1 shadow-sm">
                      <AlertTriangle className="h-3 w-3" /> Low Stock
                    </Badge>
                  )}
                </div>
                {/* Type badge */}
                <div className="absolute top-2 right-2">
                  <Badge variant="secondary" className="text-[10px] capitalize bg-white/80 backdrop-blur-sm">
                    {item.type?.replace('-', ' ')}
                  </Badge>
                </div>
              </div>

              {/* Content */}
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div>
                  <h3 className="font-semibold text-sm leading-tight">{item.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.category}</p>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-[10px] text-muted-foreground">Stock</p>
                    <p className={`text-sm font-bold ${item.quantity <= item.minStock ? 'text-red-600' : 'text-gray-900'}`}>
                      {item.quantity}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{item.unit}</p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-[10px] text-muted-foreground">Price</p>
                    <p className="text-sm font-bold text-gray-900">₹{item.price}</p>
                    <p className="text-[10px] text-muted-foreground">/{item.unit}</p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-[10px] text-muted-foreground">Zone</p>
                    <p className="text-[11px] font-medium text-gray-900 leading-tight mt-0.5">{item.storageZone || 'Store Room'}</p>
                  </div>
                </div>

                {/* Quick Adjust */}
                <div className="flex items-center gap-1.5 mt-auto">
                  <Button
                    variant="outline" size="sm" className="flex-1 h-8 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    onClick={(e) => { e.stopPropagation(); openAdjustModal(item, 'remove'); }}
                  >
                    <Minus className="h-3 w-3 mr-1" /> Remove
                  </Button>
                  <Button
                    variant="outline" size="sm" className="flex-1 h-8 text-xs text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                    onClick={(e) => { e.stopPropagation(); openAdjustModal(item, 'add'); }}
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add / Edit Item Modal ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentItem ? "Edit Item" : "Add Inventory Item"}
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Image upload */}
          <div className="flex items-center gap-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-gray-400 flex items-center justify-center cursor-pointer overflow-hidden transition-colors bg-gray-50 hover:bg-gray-100 shrink-0"
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center">
                  <ImagePlus className="h-6 w-6 text-gray-400 mx-auto" />
                  <span className="text-[10px] text-gray-400 mt-1 block">Add Photo</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelect}
            />
            <div className="flex-1 space-y-1">
              <p className="text-xs text-muted-foreground">Upload an image for this item (optional)</p>
              <p className="text-[10px] text-muted-foreground">JPG, PNG, GIF, WebP • Max 5MB</p>
              {imagePreview && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-red-500 hover:text-red-700 h-6 px-2"
                  onClick={() => { setImageFile(null); setImagePreview(null); setFormData({ ...formData, image: '' }); }}
                >
                  Remove image
                </Button>
              )}
              <Input
                placeholder="Or paste image URL..."
                className="h-8 text-xs mt-2"
                onChange={(e) => {
                  const url = e.target.value;
                  setFormData({ ...formData, image: url });
                  setImagePreview(url);
                  setImageFile(null);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <Input
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              {isAddingCategory ? (
                <div className="flex items-center gap-2">
                  <Input
                    autoFocus
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); handleAddCategory(); }
                      if (e.key === 'Escape') { setIsAddingCategory(false); setNewCategoryName(''); }
                    }}
                  />
                  <Button type="button" size="icon" className="h-8 w-8 shrink-0" onClick={handleAddCategory}>
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="outline" className="h-8 w-8 shrink-0" onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Select
                  value={formData.category || ''}
                  onValueChange={(val) => {
                    if (val === '__add_new__') {
                      setIsAddingCategory(true);
                    } else {
                      setFormData({ ...formData, category: val });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat._id} value={cat.name}>{cat.name}</SelectItem>
                    ))}
                    <SelectItem value="__add_new__" className="text-primary font-medium border-t mt-1 pt-1">
                      <span className="flex items-center gap-1"><Plus className="h-3 w-3" /> Add New Category</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantity</label>
              <Input
                type="number"
                required
                min="0"
                step="0.001"
                value={formData.quantity || ''}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Unit</label>
              <Select
                value={formData.unit || ''}
                onValueChange={(val) => setFormData({ ...formData, unit: val })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg (Kilograms)</SelectItem>
                  <SelectItem value="g">g (Grams)</SelectItem>
                  <SelectItem value="L">L (Liters)</SelectItem>
                  <SelectItem value="mL">mL (Milliliters)</SelectItem>
                  <SelectItem value="pcs">pcs (Pieces)</SelectItem>
                  <SelectItem value="box">box (Boxes)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Min Stock Alert</label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.minStock || ''}
                  onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                  className="flex-1"
                />
                <span className="text-sm font-medium text-muted-foreground w-12 text-center shrink-0">
                  {formData.unit || '-'}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price per Unit</label>
              <Input
                type="number"
                min="0"
                step="any"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
            <div className="col-span-2 grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select
                  value={formData.type || 'non-perishable'}
                  onValueChange={(val) => setFormData({ ...formData, type: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="perishable">Perishable</SelectItem>
                    <SelectItem value="non-perishable">Non-Perishable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Food Type</label>
                <Select
                  value={formData.foodType || 'n/a'}
                  onValueChange={(val) => setFormData({ ...formData, foodType: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Food Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="n/a">N/A (Not Food)</SelectItem>
                    <SelectItem value="veg">Vegetarian</SelectItem>
                    <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Storage Zone</label>
                <Select
                  value={formData.storageZone}
                  onValueChange={(val) => setFormData({ ...formData, storageZone: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Zone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Store Room">Store Room</SelectItem>
                    <SelectItem value="Kitchen">Kitchen</SelectItem>
                    <SelectItem value="Bar">Bar</SelectItem>
                    <SelectItem value="Cold Storage">Cold Storage</SelectItem>
                    <SelectItem value="Display">Display</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Supplier</label>
              <Input
                value={formData.supplier || ''}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {currentItem ? 'Updating...' : 'Adding...'}
                </span>
              ) : (
                currentItem ? 'Update' : 'Add Item'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Custom Stock Adjust Modal ── */}
      <Modal
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
        title={`${adjustType === 'add' ? 'Add' : 'Remove'} Stock: ${adjustItem?.name || ''}`}
      >
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-3">
            <div className="flex bg-muted p-1 rounded-lg bg-gray-100">
              <button
                type="button"
                onClick={() => setAdjustType('add')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  adjustType === 'add'
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Plus className="h-3 w-3 inline mr-1" /> Add
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('remove')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  adjustType === 'remove'
                    ? 'bg-red-500 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Minus className="h-3 w-3 inline mr-1" /> Remove
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Quantity</label>
            <div className="flex items-center gap-2">
              <Input
                autoFocus
                type="number"
                min="0.01"
                step="any"
                placeholder={`e.g. 750`}
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); handleCustomAdjust(); }
                }}
                className="flex-1"
              />
              {adjustItem && getUnitOptions(adjustItem.unit).length > 1 ? (
                <Select value={adjustUnit} onValueChange={setAdjustUnit}>
                  <SelectTrigger className="w-24 shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {getUnitOptions(adjustItem.unit).map((opt) => (
                      <SelectItem key={opt.label} value={opt.label}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span className="text-sm font-medium text-muted-foreground w-12 text-center shrink-0">
                  {adjustItem?.unit}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Current stock: <strong>{adjustItem?.quantity} {adjustItem?.unit}</strong>
              {adjustQty && parseFloat(adjustQty) > 0 && (() => {
                const converted = convertToBase(parseFloat(adjustQty), adjustUnit, adjustItem?.unit);
                const newStock = adjustType === 'add'
                  ? adjustItem?.quantity + converted
                  : Math.max(0, adjustItem?.quantity - converted);
                return (
                  <span>
                    {adjustUnit !== adjustItem?.unit && (
                      <span className="text-muted-foreground"> ({parseFloat(adjustQty)} {adjustUnit} = {converted} {adjustItem?.unit})</span>
                    )}
                    {' → '}
                    <strong>{parseFloat(newStock.toFixed(4))} {adjustItem?.unit}</strong>
                  </span>
                );
              })()}
            </p>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsAdjustOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCustomAdjust}
              className={adjustType === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {adjustType === 'add' ? 'Add Stock' : 'Remove Stock'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Manage Categories Modal ── */}
      <Modal
        isOpen={isCategorySettingsOpen}
        onClose={() => { setIsCategorySettingsOpen(false); setEditingCategoryId(null); setEditingCategoryName(''); setSettingsNewCatName(''); }}
        title="Manage Categories"
      >
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2">
            <Input
              placeholder="New category name..."
              value={settingsNewCatName}
              onChange={(e) => setSettingsNewCatName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); handleSettingsAddCategory(); }
              }}
            />
            <Button className="shrink-0" onClick={handleSettingsAddCategory}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
          <div className="rounded-md border divide-y max-h-[50vh] overflow-y-auto">
            {categories.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                No categories yet. Create one above.
              </div>
            ) : (
              categories.map((cat) => (
                <div key={cat._id} className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors">
                  {editingCategoryId === cat._id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        autoFocus
                        value={editingCategoryName}
                        onChange={(e) => setEditingCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); handleUpdateCategory(cat._id); }
                          if (e.key === 'Escape') { setEditingCategoryId(null); setEditingCategoryName(''); }
                        }}
                        className="h-8"
                      />
                      <Button type="button" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleUpdateCategory(cat._id)}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="icon" variant="outline" className="h-8 w-8 shrink-0" onClick={() => { setEditingCategoryId(null); setEditingCategoryName(''); }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium">{cat.name}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7"
                          onClick={() => { setEditingCategoryId(cat._id); setEditingCategoryName(cat.name); }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteCategory(cat._id, cat.name)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* ── Item Profile Modal ── */}
      <Modal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title="Item Profile"
        size="lg"
      >
        <div className="space-y-6 pt-2">
          {/* Profile Header */}
          {currentItem && (
            <div className="flex gap-4 items-start bg-gray-50 border rounded-xl p-4">
              <div className="w-24 h-24 rounded-lg bg-white border flex items-center justify-center shrink-0 overflow-hidden">
                {currentItem.image ? (
                  <img src={currentItem.image.startsWith('http') ? currentItem.image : `${SERVER_URL}${currentItem.image}`} alt={currentItem.name} className="w-full h-full object-cover" />
                ) : (
                  <Package className="h-10 w-10 text-gray-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 leading-tight">{currentItem.name}</h2>
                    <p className="text-sm text-muted-foreground">{currentItem.category} · {currentItem.type}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => { setIsProfileOpen(false); openEdit(currentItem); }}>
                      <Edit2 className="h-3.5 w-3.5 mr-1.5" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => { setIsProfileOpen(false); handleDelete(currentItem._id); }}>
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-4 gap-4 mt-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Stock</p>
                    <p className={`font-semibold ${currentItem.quantity <= currentItem.minStock ? 'text-red-600' : 'text-gray-900'}`}>
                      {currentItem.quantity} {currentItem.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Min Stock</p>
                    <p className="font-semibold text-gray-900">{currentItem.minStock} {currentItem.unit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Price</p>
                    <p className="font-semibold text-gray-900">₹{currentItem.price} /{currentItem.unit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Zone</p>
                    <p className="font-semibold text-gray-900">{currentItem.storageZone || 'Store Room'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Logs */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3 border-b pb-2">Stock History</h3>
            <div className="max-h-[40vh] overflow-y-auto pr-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Change</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center font-medium py-6 text-muted-foreground">No history found</TableCell>
                    </TableRow>
                  ) : (
                    currentLogs.map((log) => (
                      <TableRow key={log._id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="capitalize">
                          <Badge variant="outline" className={`text-[10px] font-semibold border-none text-white ${
                            log.action === 'restock' ? 'bg-green-500' :
                            log.action === 'remove' || log.action === 'usage' ? 'bg-orange-500' :
                            log.action === 'create' || log.action === 'add' ? 'bg-blue-500' : 'bg-gray-500'
                          }`}>
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className={`font-semibold ${log.quantityChange > 0 ? "text-green-600" : "text-red-600"}`}>
                          {log.quantityChange > 0 ? "+" : ""}{log.quantityChange} {currentItem?.unit}
                        </TableCell>
                        <TableCell className="font-semibold text-gray-700">{log.newQuantity} {currentItem?.unit}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">{log.reason}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </Modal>

      {/* ── Global Logs Modal ── */}
      <Modal isOpen={isGlobalLogsOpen} onClose={() => setIsGlobalLogsOpen(false)} title="Global Inventory Logs" size="lg">
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pt-4 pr-1">
          {globalLogs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No inventory history found.</p>
          ) : (
            <div className="space-y-3">
              {globalLogs.map(log => {
                const item = items.find(i => i._id === log.inventoryItemId);
                const unitStr = item && item.unit ? ` ${item.unit}` : '';
                return (
                  <div key={log._id} className="flex justify-between items-start p-4 bg-gray-50 rounded-xl border">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-sm">{log.itemName}</p>
                        <Badge variant="outline" className={`text-[10px] uppercase border-none text-white ${
                          log.action === 'restock' ? 'bg-green-500' :
                          log.action === 'remove' || log.action === 'usage' ? 'bg-orange-500' :
                          log.action === 'create' || log.action === 'add' ? 'bg-blue-500' : 'bg-gray-500'
                        }`}>
                          {log.action}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</p>
                      {log.reason && <p className="text-xs mt-1 text-gray-700 italic border-l-2 border-gray-300 pl-2">{log.reason}</p>}
                    </div>
                    <div className="text-right flex flex-col items-end">
                      <span className={`text-sm font-bold ${log.quantityChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {log.quantityChange > 0 ? '+' : ''}{log.quantityChange}{unitStr}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {log.previousQuantity}{unitStr} → {log.newQuantity}{unitStr}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* ── Low Stock Alerts Modal ── */}
      <Modal isOpen={isLowStockOpen} onClose={() => setIsLowStockOpen(false)} title="Critical Stock Alerts" size="md">
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pt-4 pr-1">
          {lowStockItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center bg-gray-50 rounded-xl border border-dashed">
              <Check className="h-10 w-10 text-green-400 mb-3" />
              <p className="font-semibold text-gray-900">All Clear!</p>
              <p className="text-sm text-gray-500 mt-1">No items are below their minimum stock threshold.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {lowStockItems.map(item => (
                <div key={item._id} className="flex justify-between items-center p-4 bg-red-50 rounded-xl border border-red-100">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-white border border-red-200 flex items-center justify-center shrink-0 overflow-hidden">
                      {item.image ? (
                        <img src={item.image.startsWith('http') ? item.image : `${SERVER_URL}${item.image}`} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-red-900 leading-tight">{item.name}</p>
                      <p className="text-xs text-red-600 opacity-80 mt-0.5">{item.category}</p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="text-sm font-bold text-red-700">
                      {item.quantity} {item.unit}
                    </span>
                    <span className="text-[10px] text-red-500/70 font-semibold uppercase mt-0.5 tracking-wider">
                      Min: {item.minStock} {item.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
