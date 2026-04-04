import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, X, RefreshCw, Filter, Flame, Leaf, ImagePlus, Check, BookOpen, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Modal from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const CATEGORIES = ['starters', 'mains', 'desserts', 'beverages', 'specials', 'anime-special'];
const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

/* ── Toggle switch helper ── */
function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${
        checked ? 'bg-green-500' : 'bg-gray-300'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-1'
      }`} />
    </button>
  );
}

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
  return UNIT_CONVERSIONS[baseUnit] || [{ label: baseUnit || '?', factor: 1 }];
};

const convertToBase = (value, selectedUnit, baseUnit) => {
  const options = getUnitOptions(baseUnit);
  const opt = options.find(o => o.label === selectedUnit);
  return opt ? value * opt.factor : value;
};

function RecipeModal({ isOpen, onClose, menuItem }) {
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inventory, setInventory] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [instructions, setInstructions] = useState('');

  // Fetch inventory to show in dropdown
  useEffect(() => {
    if (!isOpen) return;
    const fetchSelectData = async () => {
      try {
        setLoading(true);
        const invRes = await api.get('/inventory');
        setInventory(invRes.data || []);

        if (menuItem) {
          const recRes = await api.get(`/recipes/menu/${menuItem._id}`).catch(() => null);
          if (recRes && recRes.data.success && recRes.data.data) {
            const recipe = recRes.data.data;
            setInstructions(recipe.instructions || '');
            setIngredients(recipe.ingredients.map(ing => ({
              inventoryItemId: ing.inventoryItemId._id || ing.inventoryItemId,
              quantity: ing.quantity,
              unit: ing.unit,
              _tempId: Math.random().toString() // for react keys during editing
            })));
          } else {
            // New recipe
            setInstructions('');
            setIngredients([]);
          }
        }
      } catch (err) { toast.error('Failed to load recipe data'); }
      finally { setLoading(false); }
    };
    fetchSelectData();
  }, [isOpen, menuItem]);

  const addIngredientRow = () => {
    setIngredients([...ingredients, { inventoryItemId: '', quantity: '', unit: '', _tempId: Math.random().toString() }]);
  };

  const updateIngredient = (index, field, value) => {
    const newIngs = [...ingredients];
    newIngs[index][field] = value;
    
    // Auto-fill unit based on inventory selection
    if (field === 'inventoryItemId') {
      const selectedInv = inventory.find(i => i._id === value);
      if (selectedInv) newIngs[index].unit = selectedInv.unit;
    }
    setIngredients(newIngs);
  };

  const removeIngredient = (index) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!menuItem) return;

    // Validate and convert to base units
    const validIngredients = ingredients
      .filter(ing => ing.inventoryItemId && ing.quantity)
      .map(ing => {
        const selectedInv = inventory.find(i => i._id === ing.inventoryItemId);
        const baseUnit = selectedInv ? selectedInv.unit : ing.unit;
        return {
          inventoryItemId: ing.inventoryItemId,
          quantity: convertToBase(Number(ing.quantity), ing.unit, baseUnit),
          unit: baseUnit
        };
      });
    
    try {
      setIsSubmitting(true);
      const payload = {
        name: menuItem.name,
        ingredients: validIngredients,
        instructions,
        yield: 1,
        isActive: true
      };
      
      await api.post(`/recipes/menu/${menuItem._id}`, payload);
      toast.success('Recipe saved successfully');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving recipe');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Recipe: ${menuItem?.name}`} size="md">
      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading recipe info...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6 pt-4">
          <div className="space-y-3">
            <div className="flex justify-between items-end mb-2">
              <label className="text-sm font-medium">Ingredients</label>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={addIngredientRow}>
                <Plus className="h-3 w-3 mr-1" /> Add Ingredient
              </Button>
            </div>
            
            {ingredients.length === 0 ? (
              <div className="text-center py-6 bg-gray-50 border border-dashed rounded-lg text-xs text-gray-500">
                No ingredients configured. Stock won't automatically deduct.
              </div>
            ) : (
              <div className="space-y-2">
                {ingredients.map((ing, i) => (
                  <div key={ing._tempId || i} className="flex items-center gap-2">
                    <Select value={ing.inventoryItemId} onValueChange={(val) => updateIngredient(i, 'inventoryItemId', val)}>
                      <SelectTrigger className="flex-1 max-w-[200px] h-8 text-xs">
                        <SelectValue placeholder="Select inventory item..." />
                      </SelectTrigger>
                      <SelectContent>
                        {inventory.map(inv => (
                          <SelectItem key={inv._id} value={inv._id}>{inv.name} (in {inv.unit})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input type="number" min="0.001" step="0.001" placeholder="Qty" className="w-20 h-8 text-xs" value={ing.quantity} onChange={(e) => updateIngredient(i, 'quantity', e.target.value)} required />
                    <Select value={ing.unit} onValueChange={(val) => updateIngredient(i, 'unit', val)}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue placeholder="Unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {getUnitOptions(inventory.find(inv => inv._id === ing.inventoryItemId)?.unit || ing.unit).map(opt => (
                          <SelectItem key={opt.label} value={opt.label}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:bg-red-50" onClick={() => removeIngredient(i)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Instructions / Notes <span className="text-muted-foreground font-normal">(Optional)</span></label>
            <textarea
              className="w-full bg-white border border-[#e5e7e0] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500/20 resize-none h-20"
              placeholder="e.g. Bake dough for 10 mins before adding cheese..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Close</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </span>
              ) : (
                'Save Recipe Engine'
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [currentRecipeItem, setCurrentRecipeItem] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', category: 'mains', 
    isAvailable: true, isVeg: false, preparationTime: 15, tags: '', spiceLevel: 0
  });
  const [isFeatured, setIsFeatured] = useState(false); // extracted from tags for easy toggle
  
  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/menu');
      setItems(res.data.data);
    } catch (err) { 
      toast.error('Failed to load menu');
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { 
    fetchItems(); 
  }, [fetchItems]);

  // Auto-open item when navigating from omnibar search with ?highlight=id
  useEffect(() => {
    const highlightId = searchParams.get('highlight');
    if (highlightId && items.length > 0) {
      const item = items.find(i => i._id === highlightId);
      if (item) {
        openEdit(item);
        // Clean up the URL param so refreshing doesn't re-trigger
        setSearchParams({}, { replace: true });
      }
    }
  }, [items, searchParams]);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const openAdd = () => {
    setCurrentItem(null);
    setFormData({
      name: '', description: '', price: '', category: 'mains', 
      isAvailable: true, isVeg: false, preparationTime: 15, tags: '', spiceLevel: 0
    });
    setIsFeatured(false);
    setImageFile(null);
    setImagePreview(null);
    setIsModalOpen(true);
  };

  const openEdit = (item) => {
    setCurrentItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category,
      isAvailable: item.isAvailable,
      isVeg: item.isVeg,
      preparationTime: item.preparationTime,
      tags: item.tags ? item.tags.filter(t => t !== 'featured').join(', ') : '',
      spiceLevel: item.spiceLevel || 0
    });
    setIsFeatured(item.tags?.includes('featured') || false);
    setImageFile(null);
    setImagePreview(item.image ? (item.image.startsWith('http') ? item.image : `${SERVER_URL}${item.image}`) : null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key === 'tags') return; // handle tags separately
        fd.append(key, value);
      });
      
      // Process tags
      const tagArray = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
      if (isFeatured) tagArray.push('featured');
      fd.append('tags', JSON.stringify(tagArray));

      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (currentItem) {
        await api.put(`/menu/${currentItem._id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Dish updated');
      } else {
        await api.post('/menu', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Dish added');
      }
      
      setIsModalOpen(false);
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving dish');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this dish?')) return;
    try {
      await api.delete(`/menu/${id}`);
      toast.success('Dish deleted');
      fetchItems();
    } catch (error) {
      toast.error('Failed to delete dish');
    }
  };

  const handleToggleAvailability = async (id) => {
    try {
      await api.patch(`/menu/${id}/toggle`);
      setItems(items.map(item => item._id === id ? { ...item, isAvailable: !item.isAvailable } : item));
      toast.success('Availability updated');
    } catch (error) {
      toast.error('Failed to toggle availability');
    }
  };

  const filteredItems = items.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = activeCategory === 'all' || item.category === activeCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Menu</h1>
          <p className="text-muted-foreground">Manage your restaurant offerings, categories, and pricing.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" /> Add Dish
        </Button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex bg-muted p-1 rounded-lg bg-gray-100 overflow-x-auto w-full sm:w-auto hidescrollbar">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all shrink-0 ${
              activeCategory === 'all' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Items
          </button>
          {CATEGORIES.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveCategory(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all shrink-0 capitalize ${
                activeCategory === tab ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>
        <div className="relative flex-1 sm:max-w-sm w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search menu..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── Card Grid ── */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading menu...</div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No dishes found in this category.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item._id}
              className={`group rounded-xl border shadow-sm transition-all duration-200 overflow-hidden flex flex-col ${
                item.isAvailable ? 'bg-white hover:shadow-md' : 'bg-gray-50 opacity-80'
              }`}
            >
              {/* Image Header */}
              <div className="relative h-44 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center overflow-hidden">
                {item.image ? (
                  <img
                    src={item.image.startsWith('http') ? item.image : `${SERVER_URL}${item.image}`}
                    alt={item.name}
                    className={`w-full h-full object-cover transition-transform duration-500 ${!item.isAvailable && 'grayscale-[0.5]'}`}
                  />
                ) : (
                  <div className="text-gray-300 flex flex-col items-center">
                    <span className="text-4xl mb-2">🍽️</span>
                    <span className="text-xs font-medium">No photo</span>
                  </div>
                )}
                
                {/* Badges Overlay */}
                <div className="absolute top-2 left-2 flex flex-col gap-1.5 z-10">
                  {/* Veg / Non-Veg Indicator */}
                  <div className={`w-5 h-5 bg-white/90 backdrop-blur-sm rounded-sm border flex items-center justify-center p-[3px] shadow-sm ${item.isVeg ? 'border-green-600' : 'border-red-600'}`} title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}>
                    <div className={`w-full h-full rounded-full ${item.isVeg ? 'bg-green-600' : 'bg-red-600'}`} />
                  </div>
                  
                  {/* Spicy Indicator */}
                  {item.spiceLevel > 0 && (
                    <Badge variant="secondary" className="text-[10px] flex items-center gap-0.5 bg-orange-100 text-orange-700 border-none shadow-sm px-1.5">
                      {Array(item.spiceLevel).fill(<Flame className="h-2.5 w-2.5" />)}
                    </Badge>
                  )}
                </div>

                <div className="absolute top-2 right-2 flex flex-col items-end gap-1.5 z-10">
                  {/* Featured Badge */}
                  {item.tags?.includes('featured') && (
                    <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-700 border-none shadow-sm">
                      ★ Featured
                    </Badge>
                  )}
                  {/* Availability Badge */}
                  {!item.isAvailable && (
                    <Badge variant="secondary" className="text-[10px] bg-gray-800 text-white border-none shadow-sm">
                      Out of stock
                    </Badge>
                  )}
                </div>
              </div>

              {/* Content Body */}
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1">
                    <h3 className="font-bold text-[15px] leading-tight text-gray-900 group-hover:text-green-700 transition-colors line-clamp-1">{item.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">{item.category}</p>
                  </div>
                  <span className="font-bold text-base text-gray-900 shrink-0">₹{item.price}</span>
                </div>

                {item.description && (
                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed flex-1">
                    {item.description}
                  </p>
                )}

                {/* Footer details */}
                <div className="flex flex-wrap items-center gap-2 mt-auto pt-2 border-t">
                  <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    ⏱️ {item.preparationTime} min run
                  </span>
                  {item.tags?.filter(t => t !== 'featured').slice(0, 2).map(tag => (
                    <span key={tag} className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full capitalize">
                      {tag}
                    </span>
                  ))}
                  
                  {/* Actions (right aligned) */}
                  <div className="flex items-center gap-1 ml-auto">
                    <div className="mr-2 flex items-center" title="Toggle availability">
                      <Toggle checked={item.isAvailable} onChange={() => handleToggleAvailability(item._id)} />
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-500 hover:text-blue-700 hover:bg-blue-50" title="Recipe" onClick={() => { setCurrentRecipeItem(item); setIsRecipeModalOpen(true); }}>
                      <BookOpen className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => openEdit(item)}>
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50" title="Delete" onClick={() => handleDelete(item._id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add / Edit Dish Modal ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentItem ? "Edit Dish" : "Add Dish"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          
          {/* Image upload */}
          <div className="flex items-center gap-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-28 h-24 rounded-xl border-2 border-dashed border-gray-300 hover:border-gray-400 flex items-center justify-center cursor-pointer overflow-hidden transition-colors bg-gray-50 hover:bg-gray-100 shrink-0"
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
              <p className="text-sm font-medium">Dish Photo</p>
              <p className="text-xs text-muted-foreground">Upload a mouth-watering photo of your dish.</p>
              <p className="text-[10px] text-muted-foreground">JPG, PNG, WebP • Max 5MB</p>
              {imagePreview && (
                <Button type="button" variant="ghost" size="sm" className="text-xs text-red-500 hover:text-red-700 h-6 px-2 mt-1" onClick={() => { setImageFile(null); setImagePreview(null); }}>
                  Remove image
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Dish Name</label>
              <Input
                required
                placeholder="e.g. Naruto Ramen"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select
                value={formData.category}
                onValueChange={(val) => setFormData({ ...formData, category: val })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Price (₹)</label>
              <Input
                type="number"
                required
                min="0"
                placeholder="0.00"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
            
            <div className="col-span-2 space-y-2">
              <div className="flex justify-between">
                <label className="text-sm font-medium">Description</label>
                <span className="text-[10px] text-gray-400">{(formData.description || '').length} / 250</span>
              </div>
              <textarea 
                className="w-full bg-white border border-[#e5e7e0] rounded-[10px] px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none h-20"
                placeholder="Ingredients and description..."
                value={formData.description}
                maxLength={250}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Config toggles */}
            <div className="col-span-2 border rounded-xl p-4 bg-gray-50/50 grid grid-cols-2 gap-y-4">
              <div className="flex items-center justify-between pr-4 border-r">
                <div>
                  <label className="text-sm font-medium flex items-center gap-1"><Leaf className="h-3.5 w-3.5 text-green-600"/> Vegetarian</label>
                  <p className="text-[10px] text-gray-500">Green / Red mark</p>
                </div>
                <Toggle checked={formData.isVeg} onChange={() => setFormData(f => ({ ...f, isVeg: !f.isVeg }))} />
              </div>
              <div className="flex items-center justify-between pl-4">
                <div>
                  <label className="text-sm font-medium text-amber-600">★ Featured Dish</label>
                  <p className="text-[10px] text-gray-500">Highlight on menu</p>
                </div>
                <Toggle checked={isFeatured} onChange={() => setIsFeatured(!isFeatured)} />
              </div>
              <div className="col-span-2 pt-4 border-t mt-1 grid grid-cols-2 gap-4">
                <div className="space-y-2 pr-4 border-r">
                  <label className="text-sm font-medium flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-orange-500"/> Spice Level (0-3)</label>
                  <Input type="number" min="0" max="3" value={formData.spiceLevel} onChange={e => setFormData(f=>({ ...f, spiceLevel: parseInt(e.target.value) || 0 }))} />
                </div>
                <div className="space-y-2 pl-4">
                  <label className="text-sm font-medium">Prep Time (min)</label>
                  <Input type="number" min="1" value={formData.preparationTime} onChange={e => setFormData(f=>({ ...f, preparationTime: e.target.value }))} />
                </div>
              </div>
            </div>

            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Tags (Optional)</label>
              <Input
                placeholder="e.g. vegan, gluten-free, chef special"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              />
              <p className="text-[10px] text-muted-foreground">Comma separated tags for filtering and display.</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {currentItem ? 'Updating Dish...' : 'Publishing Dish...'}
                </span>
              ) : (
                currentItem ? 'Update Dish' : 'Publish Dish'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Recipe Modal ── */}
      <RecipeModal 
        isOpen={isRecipeModalOpen} 
        onClose={() => { setIsRecipeModalOpen(false); setCurrentRecipeItem(null); }} 
        menuItem={currentRecipeItem} 
      />
    </div>
  );
}
