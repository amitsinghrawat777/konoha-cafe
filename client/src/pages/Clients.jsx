import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import {
  Plus, Search, Pencil, Trash2, Phone, Mail, Crown,
  Users, UserCheck, ArrowUpDown, Eye,
} from 'lucide-react';

const defaultForm = { name: '', phone: '', email: '', notes: '', isVIP: false };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [sortKey, setSortKey] = useState('name');
  const [sortAsc, setSortAsc] = useState(true);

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

  const openCreate = () => { setEditClient(null); setForm(defaultForm); setIsModalOpen(true); };

  const openEdit = (c) => {
    setEditClient(c);
    setForm({ name: c.name, phone: c.phone, email: c.email || '', notes: c.notes || '', isVIP: c.isVIP });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const sorted = [...clients].sort((a, b) => {
    let va = a[sortKey], vb = b[sortKey];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = (vb || '').toLowerCase(); }
    if (va < vb) return sortAsc ? -1 : 1;
    if (va > vb) return sortAsc ? 1 : -1;
    return 0;
  });

  const vipCount = clients.filter(c => c.isVIP).length;
  const totalSpent = clients.reduce((sum, c) => sum + (c.totalSpent || 0), 0);

  return (
    <div className="space-y-4 animate-slide-up">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Clients</h1>
          <p className="text-[11px] text-gray-400 mt-0.5">{clients.length} registered guests</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input className="pl-8 w-52 h-8 text-xs" placeholder="Search clients..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5 h-8 text-xs">
            <Plus size={12} /> Add Client
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Clients', value: clients.length, icon: Users, bg: 'bg-green-100', color: 'text-green-600' },
          { label: 'VIP Clients', value: vipCount, icon: Crown, bg: 'bg-yellow-100', color: 'text-yellow-600' },
          { label: 'Total Revenue', value: `₹${totalSpent.toLocaleString('en-IN')}`, icon: UserCheck, bg: 'bg-blue-100', color: 'text-blue-500' },
          { label: 'Avg per Client', value: clients.length ? `₹${Math.round(totalSpent / clients.length).toLocaleString('en-IN')}` : '₹0', icon: ArrowUpDown, bg: 'bg-purple-100', color: 'text-purple-500' },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <Card key={label} className="hover:border-[#d1d5db] transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-gray-400">{label}</span>
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', bg)}>
                  <Icon size={14} className={color} />
                </div>
              </div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium text-sm">No clients found</p>
            <p className="text-gray-400 text-xs mt-1">Add your first client to get started</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('name')}>
                  <span className="flex items-center gap-1">Client <ArrowUpDown size={10} className="text-gray-300" /></span>
                </TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('totalVisits')}>
                  <span className="flex items-center gap-1">Visits <ArrowUpDown size={10} className="text-gray-300" /></span>
                </TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('totalSpent')}>
                  <span className="flex items-center gap-1">Spent <ArrowUpDown size={10} className="text-gray-300" /></span>
                </TableHead>
                <TableHead>Last Visit</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map(c => (
                <TableRow key={c._id}>
                  <TableCell>
                    <Link to={`/clients/${c._id}`} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-100 to-emerald-200 flex items-center justify-center shrink-0">
                        <span className="text-green-700 font-bold text-xs">{c.name[0].toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-gray-900 truncate">{c.name}</span>
                          {c.isVIP && <Badge variant="warning" className="text-[9px] px-1.5 py-0">VIP</Badge>}
                        </div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="text-xs text-gray-600 flex items-center gap-1"><Phone size={10} className="text-gray-400" />{c.phone}</p>
                      {c.email && <p className="text-xs text-gray-400 flex items-center gap-1"><Mail size={10} />{c.email}</p>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-bold text-gray-900">{c.totalVisits}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-bold text-green-600">₹{(c.totalSpent || 0).toLocaleString('en-IN')}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-gray-400">
                      {c.lastVisit ? new Date(c.lastVisit).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5">
                      <Link to={`/clients/${c._id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><Eye size={13} /></Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
                        <Pencil size={13} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => handleDelete(c._id)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editClient ? 'Edit Client' : 'Add Client'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Full Name</label>
            <Input value={form.name} onChange={e => f(e.target.value, 'name')} required placeholder="e.g. Naruto Uzumaki" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone</label>
            <Input value={form.phone} onChange={e => f(e.target.value, 'phone')} required placeholder="9876543210" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Email</label>
            <Input type="email" value={form.email} onChange={e => f(e.target.value, 'email')} placeholder="optional" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Notes</label>
            <textarea className="flex w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none"
              rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Any preferences or notes..." />
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-[#e5e7e0] hover:bg-gray-50 transition-colors">
            <input type="checkbox" checked={form.isVIP} onChange={e => f(e.target.checked, 'isVIP')} className="accent-yellow-500 w-4 h-4" />
            <Crown size={14} className="text-yellow-500" />
            <span className="text-sm font-medium text-gray-700">Mark as VIP</span>
          </label>
          <Separator />
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1">{editClient ? 'Update' : 'Add'} Client</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
