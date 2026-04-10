import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import {
  Plus, Search, Pencil, Trash2, Phone, Mail, Crown, AlertCircle,
  Users, UserCheck, ArrowUpDown, Eye, Clock,
} from 'lucide-react';

const defaultForm = { name: '', phone: '', email: '', notes: '', isVIP: false };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'vip', 'recent'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [sortKey, setSortKey] = useState('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [errors, setErrors] = useState({});

  useEffect(() => { fetchClients(); }, []);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clients', { params: search ? { search } : {} });
      setClients(res.data.data);
    } catch { toast.error('Failed to load clients'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const t = setTimeout(fetchClients, 400);
    return () => clearTimeout(t);
  }, [search]);

  const openCreate = () => { setEditClient(null); setForm(defaultForm); setErrors({}); setIsModalOpen(true); };

  const openEdit = (c) => {
    setEditClient(c);
    setForm({ name: c.name, phone: c.phone, email: c.email || '', notes: c.notes || '', isVIP: c.isVIP });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ── Front-end Safety Gate ───────────────────────────────
    const gate = {};
    const phone = form.phone.replace(/\D/g, '');
    if (phone.length !== 10) {
      gate.phone = 'Must be exactly 10 digits';
    } else if (clients.some(c => c.phone === phone && (!editClient || c._id !== editClient._id))) {
      gate.phone = 'Phone number already registered';
    }
    if (form.email) {
      const dup = clients.some(c =>
        c.email?.toLowerCase() === form.email.toLowerCase() && (!editClient || c._id !== editClient._id)
      );
      if (dup) gate.email = 'Email already registered';
    }
    if (Object.keys(gate).length > 0) {
      setErrors(gate);
      toast.error('Please fix the highlighted errors');
      return;
    }
    // ─────────────────────────────────────────────────

    try {
      if (editClient) {
        const res = await api.put(`/clients/${editClient._id}`, form);
        setClients(prev => prev.map(c => c._id === editClient._id ? res.data.data : c));
        toast.success('Client updated');
      } else {
        const res = await api.post('/clients', form);
        setClients(prev => [res.data.data, ...prev]);
        toast.success('Client added');
      }
      setIsModalOpen(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this client?')) return;
    try {
      await api.delete(`/clients/${id}`);
      setClients(prev => prev.filter(c => c._id !== id));
      toast.success('Client deleted');
    } catch { toast.error('Failed to delete'); }
  };

  // ── Field handlers with real-time validation ────────────────
  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const handlePhone = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    f(digits, 'phone');
    const isDup = digits.length === 10 &&
      clients.some(c => c.phone === digits && (!editClient || c._id !== editClient._id));
    setErrors(prev => ({
      ...prev,
      phone: !digits ? null
        : digits.length < 10 ? 'Must be exactly 10 digits'
        : isDup ? 'Phone number already registered'
        : null,
    }));
  };

  const handleEmail = (val) => {
    f(val, 'email');
    const isDup = val && clients.some(c =>
      c.email?.toLowerCase() === val.toLowerCase() && (!editClient || c._id !== editClient._id)
    );
    setErrors(prev => ({ ...prev, email: isDup ? 'Email already registered' : null }));
  };
  // ─────────────────────────────────────────────────

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  // Filtering
  let filtered = [...clients];
  if (activeTab === 'vip') filtered = filtered.filter(c => c.isVIP);
  if (activeTab === 'recent') {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    filtered = filtered.filter(c => new Date(c.createdAt) >= thirtyDaysAgo || new Date(c.lastVisit) >= thirtyDaysAgo);
  }

  // Sorting
  const sorted = filtered.sort((a, b) => {
    let va = a[sortKey], vb = b[sortKey];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = (vb || '').toLowerCase(); }
    if (va < vb) return sortAsc ? -1 : 1;
    if (va > vb) return sortAsc ? 1 : -1;
    return 0;
  });

  const vipCount = clients.filter(c => c.isVIP).length;
  const totalSpent = clients.reduce((sum, c) => sum + (c.totalSpent || 0), 0);

  return (
    <div className="space-y-4 animate-slide-up pb-10">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Clients</h1>
          <p className="text-[12px] font-medium text-gray-500 mt-0.5">{clients.length} total registered guests</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-green-600 transition-colors" />
            <Input className="pl-8 w-56 h-9 text-xs transition-shadow shadow-sm focus-visible:ring-1 focus-visible:ring-green-500" placeholder="Search by name, phone..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5 h-9 text-xs px-4 shadow-sm">
            <Plus size={14} /> New Client
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Clients', value: clients.length, icon: Users, bg: 'bg-green-100', color: 'text-green-600', border: 'border-green-200' },
          { label: 'VIP Clients', value: vipCount, icon: Crown, bg: 'bg-yellow-100', color: 'text-amber-600', border: 'border-yellow-200' },
          { label: 'Total Revenue', value: `₹${totalSpent.toLocaleString('en-IN')}`, icon: UserCheck, bg: 'bg-blue-100', color: 'text-blue-600', border: 'border-blue-200' },
          { label: 'Avg per Client', value: clients.length ? `₹${Math.round(totalSpent / clients.length).toLocaleString('en-IN')}` : '₹0', icon: ArrowUpDown, bg: 'bg-indigo-100', color: 'text-indigo-600', border: 'border-indigo-200' },
        ].map(({ label, value, icon: Icon, bg, color, border }) => (
          <Card key={label} className="hover:border-[#d1d5db] transition-all shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border', bg, border)}>
                  <Icon size={18} className={color} strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                  <p className="text-lg font-extrabold text-gray-900 mt-0.5 leading-none">{value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-2xl border border-[#e5e7e0] shadow-[0_1px_4px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
        {/* Tabs Row */}
        <div className="flex items-center px-4 pt-3 gap-6 border-b border-[#e5e7e0] bg-gray-50/50">
          <button
            onClick={() => setActiveTab('all')}
            className={cn(
               "pb-2.5 text-sm font-semibold transition-all border-b-2 relative top-px",
              activeTab === 'all' ? "text-gray-900 border-green-600" : "text-gray-500 border-transparent hover:text-gray-700"
            )}
          >
            All Clients
            <span className="ml-1.5 text-[10px] bg-gray-100 text-gray-600 py-0.5 px-2 rounded-full font-bold">{clients.length}</span>
          </button>
          <button
            onClick={() => setActiveTab('vip')}
            className={cn(
               "pb-2.5 text-sm font-semibold transition-all border-b-2 relative top-px",
              activeTab === 'vip' ? "text-amber-600 border-amber-500" : "text-gray-500 border-transparent hover:text-gray-700"
            )}
          >
            VIP Guests
            <span className="ml-1.5 text-[10px] bg-amber-50 text-amber-700 py-0.5 px-2 rounded-full font-bold">{vipCount}</span>
          </button>
          <button
            onClick={() => setActiveTab('recent')}
            className={cn(
               "pb-2.5 text-sm font-semibold transition-all border-b-2 relative top-px",
              activeTab === 'recent' ? "text-blue-600 border-blue-500" : "text-gray-500 border-transparent hover:text-gray-700"
            )}
          >
            Recent Activity
          </button>
        </div>

        {/* Table Area */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-[3px] border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="py-24 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3">
              <Users size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-800 font-bold text-base">No clients found</p>
            <p className="text-gray-400 text-sm mt-1 max-w-sm">
              {search ? "We couldn't find any clients matching your search." : "Build your customer database by adding your first client."}
            </p>
            {search && (
              <Button variant="outline" size="sm" onClick={() => setSearch('')} className="mt-4">
                Clear Search
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto min-h-[40vh]">
            <Table>
              <TableHeader className="bg-transparent">
                <TableRow className="border-b border-[#e5e7e0] hover:bg-transparent">
                  <TableHead className="px-5 py-3 h-auto cursor-pointer select-none" onClick={() => toggleSort('name')}>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Client Profile {sortKey === 'name' ? <ArrowUpDown size={11} className="text-green-600" /> : <ArrowUpDown size={11} className="text-gray-300" />}
                    </span>
                  </TableHead>
                  <TableHead className="px-5 py-3 h-auto">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Contact Info</span>
                  </TableHead>
                  <TableHead className="px-5 py-3 h-auto cursor-pointer select-none" onClick={() => toggleSort('totalVisits')}>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Visits {sortKey === 'totalVisits' ? <ArrowUpDown size={11} className="text-green-600" /> : <ArrowUpDown size={11} className="text-gray-300" />}
                    </span>
                  </TableHead>
                  <TableHead className="px-5 py-3 h-auto cursor-pointer select-none" onClick={() => toggleSort('totalSpent')}>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      LTV (Spent) {sortKey === 'totalSpent' ? <ArrowUpDown size={11} className="text-green-600" /> : <ArrowUpDown size={11} className="text-gray-300" />}
                    </span>
                  </TableHead>
                  <TableHead className="px-5 py-3 h-auto">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      <Clock size={11} /> Last Visit
                    </span>
                  </TableHead>
                  <TableHead className="px-5 py-3 h-auto text-right">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Manage</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map(c => (
                  <TableRow key={c._id} className="hover:bg-gray-50/80 transition-colors border-b border-gray-100 group">
                    <TableCell className="px-5 py-3">
                      <Link to={`/clients/${c._id}`} className="flex items-center gap-3">
                        <div className="relative">
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center shrink-0 border shadow-sm",
                            c.isVIP ? "bg-gradient-to-br from-amber-100 to-yellow-200 border-yellow-300" : "bg-gradient-to-br from-green-50 to-emerald-100 border-green-200"
                          )}>
                            <span className={cn(
                              "font-bold text-sm",
                              c.isVIP ? "text-amber-800" : "text-green-700"
                            )}>
                              {c.name[0]?.toUpperCase()}
                            </span>
                          </div>
                          {c.isVIP && (
                            <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm border border-yellow-200">
                              <Crown size={10} className="text-amber-500" strokeWidth={3} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-gray-900 truncate group-hover:text-green-700 transition-colors">{c.name}</span>
                            {c.isVIP && <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-transparent text-[9px] px-1.5 py-0 font-bold uppercase tracking-wider">VIP</Badge>}
                          </div>
                          <p className="text-xs text-gray-500 truncate mt-0.5">#{c._id?.slice(-5).toUpperCase()}</p>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="px-5 py-3 align-middle">
                      <div className="space-y-1">
                        <p className="text-[13px] text-gray-700 font-medium flex items-center gap-1.5">
                          <Phone size={11} className="text-gray-400" /> {c.phone}
                        </p>
                        {c.email && (
                          <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                            <Mail size={11} className="text-gray-400" /> {c.email}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3 align-middle">
                      <Badge variant="secondary" className="bg-gray-100 hover:bg-gray-100 text-gray-700 font-bold px-2.5">
                        {c.totalVisits || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-5 py-3 align-middle">
                      <span className="text-sm font-bold text-green-600">₹{(c.totalSpent || 0).toLocaleString('en-IN')}</span>
                    </TableCell>
                    <TableCell className="px-5 py-3 align-middle">
                      {c.lastVisit ? (
                        <div>
                          <p className="text-[13px] text-gray-800 font-medium">{new Date(c.lastVisit).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{new Date(c.lastVisit).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300 font-medium">Never</span>
                      )}
                    </TableCell>
                    <TableCell className="px-5 py-3 text-right align-middle">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link to={`/clients/${c._id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-green-600 hover:bg-green-50"><Eye size={14} /></Button>
                        </Link>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => openEdit(c)}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50" onClick={() => handleDelete(c._id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editClient ? 'Edit Client Profile' : 'New Client'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label className="text-xs font-bold text-gray-700 mb-1.5 block">Full Name <span className="text-red-500">*</span></label>
            <Input className="h-9 focus-visible:ring-green-500" value={form.name} onChange={e => f(e.target.value, 'name')} required placeholder="e.g. Naruto Uzumaki" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 mb-1.5 block">Phone Number <span className="text-red-500">*</span></label>
            <Input
              className={`h-9 focus-visible:ring-green-500 ${errors.phone ? 'border-red-400 focus-visible:ring-red-300' : ''}`}
              value={form.phone}
              onChange={e => handlePhone(e.target.value)}
              required
              inputMode="numeric"
              placeholder="9876543210"
            />
            {errors.phone && (
              <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={10} />{errors.phone}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 mb-1.5 block">Email Address</label>
            <Input
              className={`h-9 focus-visible:ring-green-500 ${errors.email ? 'border-red-400 focus-visible:ring-red-300' : ''}`}
              type="email"
              value={form.email}
              onChange={e => handleEmail(e.target.value)}
              placeholder="naruto@hiddenleaf.com"
            />
            {errors.email && (
              <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={10} />{errors.email}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 mb-1.5 block">Customer Notes & Preferences</label>
            <textarea className="flex w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none"
              rows={3} value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Allergies, favorite seating, regular orders..." />
          </div>
          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition-colors">
              <input type="checkbox" checked={form.isVIP} onChange={e => f(e.target.checked, 'isVIP')} className="accent-amber-500 w-4 h-4 scale-110" />
              <div className="flex items-center gap-1.5 flex-1 cursor-pointer">
                <Crown size={16} className="text-amber-500" />
                <span className="text-sm font-bold text-amber-900">Mark as VIP Guest</span>
              </div>
            </label>
          </div>
          <Separator className="my-2" />
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1 h-9 font-semibold" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1 h-9 font-semibold bg-green-600 hover:bg-green-700 text-white">{editClient ? 'Save Changes' : 'Create Client'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
