import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Badge } from '../components/ui/badge';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Phone, Mail, Crown, ExternalLink } from 'lucide-react';

const defaultForm = { name: '', phone: '', email: '', notes: '', isVIP: false };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [form, setForm] = useState(defaultForm);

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

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-gray-900 font-bold text-lg">Clients</h2>
          <p className="text-brand-muted text-sm">{clients.length} registered guests</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
            <input className="input pl-8 w-44" placeholder="Search clients..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={openCreate} className="btn-primary"><Plus size={14} /> Add Client</button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : clients.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-700 font-medium">No clients found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {clients.map(c => (
            <div key={c._id} className="card hover:border-green-200 transition-colors relative">
              <div className="flex items-start justify-between gap-2 mb-3">
                <Link to={`/clients/${c._id}`} className="flex items-center gap-2.5 flex-1 min-w-0 hover:opacity-80 transition-opacity">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-200 to-emerald-400 flex items-center justify-center shrink-0">
                    <span className="text-white font-bold text-sm">{c.name[0].toUpperCase()}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-gray-900 font-semibold text-sm truncate">{c.name}</p>
                      {c.isVIP && <Crown size={12} className="text-yellow-400 shrink-0" />}
                    </div>
                    <p className="text-brand-muted text-xs flex items-center gap-1"><Phone size={10} />{c.phone}</p>
                  </div>
                </Link>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="p-1.5 text-brand-muted hover:text-gray-900 hover:bg-brand-surface rounded-lg"><Pencil size={12} /></button>
                  <button onClick={() => handleDelete(c._id)} className="p-1.5 text-brand-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={12} /></button>
                </div>
              </div>
              {c.email && <p className="text-brand-muted text-xs flex items-center gap-1 mb-2"><Mail size={10} />{c.email}</p>}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-brand-border">
                <div className="text-center">
                  <p className="text-gray-900 font-bold text-base">{c.totalVisits}</p>
                  <p className="text-brand-muted text-xs">Visits</p>
                </div>
                <div className="text-center">
                  <p className="text-orange-400 font-bold text-base">₹{c.totalSpent?.toLocaleString('en-IN') || 0}</p>
                  <p className="text-brand-muted text-xs">Spent</p>
                </div>
              </div>
              {c.lastVisit && (
                <p className="text-brand-muted text-xs mt-2 text-center">
                  Last visit: {new Date(c.lastVisit).toLocaleDateString('en-IN')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editClient ? 'Edit Client' : 'Add Client'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div><label className="label">Full Name</label><input className="input" value={form.name} onChange={e => f(e.target.value, 'name')} required /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => f(e.target.value, 'phone')} required /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={e => f(e.target.value, 'email')} /></div>
          <div><label className="label">Notes</label><textarea className="input resize-none" rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isVIP} onChange={e => f(e.target.checked, 'isVIP')} className="accent-yellow-500" />
            <span className="text-gray-900 text-sm flex items-center gap-1.5"><Crown size={13} className="text-yellow-400" /> Mark as VIP</span>
          </label>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">{editClient ? 'Update' : 'Add'} Client</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
