import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import Modal from '../components/ui/Modal';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  Plus, Pencil, Trash2, Search, Phone, Mail,
  UserCheck, UserX, Users, RefreshCw, ChefHat, ArrowUpDown, Shield, KeyRound,
} from 'lucide-react';

const ROLES = ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'];

const ROLE_BADGE = {
  manager:   'purple',
  chef:      'orange',
  waiter:    'info',
  bartender: 'warning',
  host:      'success',
  cashier:   'default',
  delivery:  'muted',
};

const AVATARS = ['\u{1F9D1}\u200D\u{1F373}', '\u{1F468}\u200D\u{1F373}', '\u{1F469}\u200D\u{1F373}', '\u{1F9D1}\u200D\u{1F4BC}', '\u{1F46E}', '\u{1F9B8}', '\u{1F9D9}', '\u{1F469}\u200D\u{1F4BC}'];

const SYSTEM_ROLES = ['chef', 'counter', 'admin'];

const defaultForm = { name: '', phone: '', email: '', role: 'waiter', salary: '', notes: '', systemAccess: false, systemEmail: '', systemPassword: '', systemRole: 'chef', systemMpin: '' };

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.data);
    } catch { toast.error('Failed to load employees'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const openCreate = () => { setEditMember(null); setForm(defaultForm); setShowModal(true); };

  const openEdit = (m) => {
    setEditMember(m);
    const hasLinkedUser = !!m.userId;
    setForm({
      name: m.name, phone: m.phone, email: m.email || '', role: m.role, salary: m.salary || '', notes: m.notes || '',
      systemAccess: hasLinkedUser,
      systemEmail: m.userId?.email || '',
      systemPassword: '',
      systemRole: m.userId?.role || 'chef',
      systemMpin: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, salary: Number(form.salary) };
      // Include system access fields
      if (form.systemAccess) {
        payload.systemAccess = true;
        payload.systemEmail = form.systemEmail;
        payload.systemPassword = form.systemPassword;
        payload.systemRole = form.systemRole;
        if (form.systemMpin) payload.systemMpin = form.systemMpin;
      } else {
        payload.systemAccess = false;
      }
      if (editMember) {
        await api.put(`/employees/${editMember._id}`, payload);
        toast.success('Employee updated');
      } else {
        await api.post('/employees', payload);
        toast.success('Employee added');
      }
      fetchEmployees();
      setShowModal(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this employee?')) return;
    try {
      await api.delete(`/employees/${id}`);
      setEmployees(prev => prev.filter(e => e._id !== id));
      toast.success('Employee removed');
    } catch { toast.error('Failed to delete'); }
  };

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const filtered = employees.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
    const matchRole = roleFilter === 'all' || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const activeCount = employees.filter(m => m.isActive).length;
  const roleCounts = Object.fromEntries(ROLES.map(r => [r, employees.filter(m => m.role === r).length]));
  const totalSalary = employees.reduce((sum, m) => sum + (m.salary || 0), 0);

  return (
    <div className="space-y-4 animate-slide-up">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Employees</h1>
          <p className="text-[11px] text-gray-400 mt-0.5">{employees.length} members &middot; {activeCount} active</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchEmployees} className="gap-1.5 h-8 text-xs">
            <RefreshCw size={11} /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate} className="gap-1.5 h-8 text-xs">
            <Plus size={12} /> Add Employee
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Staff', value: employees.length, icon: Users, bg: 'bg-green-100', color: 'text-green-600' },
          { label: 'Active', value: activeCount, icon: UserCheck, bg: 'bg-blue-100', color: 'text-blue-500' },
          { label: 'Inactive', value: employees.length - activeCount, icon: UserX, bg: 'bg-orange-100', color: 'text-orange-500' },
          { label: 'Monthly Payroll', value: `₹${totalSalary.toLocaleString('en-IN')}`, icon: ChefHat, bg: 'bg-purple-100', color: 'text-purple-500' },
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

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-1.5 flex-wrap">
          <button onClick={() => setRoleFilter('all')}
            className={cn(
              'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all',
              roleFilter === 'all' ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
            )}>
            All ({employees.length})
          </button>
          {ROLES.map(r => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={cn(
                'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all capitalize',
                roleFilter === r ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
              )}>
              {r} ({roleCounts[r]})
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input className="pl-8 w-48 h-8 text-xs" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium text-sm">No employees found</p>
            <p className="text-gray-400 text-xs mt-1">Add your first employee to get started</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(m => {
                const avatar = AVATARS[m.name.charCodeAt(0) % AVATARS.length];
                return (
                  <TableRow key={m._id} className={!m.isActive ? 'opacity-50' : ''}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gray-100 border border-[#e5e7e0] flex items-center justify-center text-base shrink-0">
                          {avatar}
                        </div>
                        <span className="text-sm font-semibold text-gray-900">{m.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ROLE_BADGE[m.role] || 'muted'} className="capitalize text-[11px]">
                        {m.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="text-xs text-gray-600 flex items-center gap-1"><Phone size={10} className="text-gray-400" />{m.phone}</p>
                        {m.email && <p className="text-xs text-gray-400 flex items-center gap-1"><Mail size={10} />{m.email}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-gray-400">
                        {new Date(m.joinDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </TableCell>
                    <TableCell>
                      {m.salary > 0 ? (
                        <span className="text-sm font-bold text-green-600">₹{m.salary.toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className={cn('flex items-center gap-1.5 text-xs font-medium', m.isActive ? 'text-green-600' : 'text-gray-400')}>
                        {m.isActive ? <UserCheck size={12} /> : <UserX size={12} />}
                        {m.isActive ? 'Active' : 'Inactive'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {m.userId ? (
                        <div className="flex items-center gap-1.5">
                          <Badge variant={m.userId.role === 'counter' ? 'info' : 'orange'} className="capitalize text-[10px]">
                            <Shield size={9} className="mr-0.5" />{m.userId.role}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}>
                          <Pencil size={13} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => handleDelete(m._id)}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editMember ? 'Edit Employee' : 'Add Employee'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Full Name</label>
            <Input value={form.name} onChange={e => f(e.target.value, 'name')} required placeholder="e.g. Kakashi Hatake" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone</label>
              <Input value={form.phone} onChange={e => f(e.target.value, 'phone')} required placeholder="9876543210" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Email</label>
              <Input type="email" value={form.email} onChange={e => f(e.target.value, 'email')} placeholder="optional" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Role</label>
              <select
                className="flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors"
                value={form.role} onChange={e => f(e.target.value, 'role')}>
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">Salary (₹/mo)</label>
              <Input type="number" value={form.salary} onChange={e => f(e.target.value, 'salary')} placeholder="25000" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Notes</label>
            <textarea
              className="flex w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none"
              rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Any additional notes..." />
          </div>
          <Separator />
          {/* System Access */}
          <div className="space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.systemAccess}
                onChange={e => f(e.target.checked, 'systemAccess')}
                className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <div className="flex items-center gap-1.5">
                <KeyRound size={13} className="text-gray-500" />
                <span className="text-xs font-semibold text-gray-700">System Access</span>
              </div>
              <span className="text-[10px] text-gray-400 ml-auto">Allow login to ServeOS</span>
            </label>
            {form.systemAccess && (
              <div className="space-y-3 pl-6 border-l-2 border-green-200 ml-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">Login Email *</label>
                    <Input type="email" value={form.systemEmail} onChange={e => f(e.target.value, 'systemEmail')} required placeholder="user@konohacafe.com" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                      {editMember?.userId ? 'New Password' : 'Password *'}
                    </label>
                    <Input type="password" value={form.systemPassword} onChange={e => f(e.target.value, 'systemPassword')}
                      required={!editMember?.userId} placeholder={editMember?.userId ? 'Leave blank to keep' : 'Min 6 chars'} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">System Role *</label>
                    <select
                      className="flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors"
                      value={form.systemRole} onChange={e => f(e.target.value, 'systemRole')}>
                      {SYSTEM_ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                    </select>
                  </div>
                  {form.systemRole === 'counter' && (
                    <div>
                      <label className="text-xs font-medium text-gray-500 mb-1.5 block">MPIN (4-6 digits)</label>
                      <Input type="text" inputMode="numeric" maxLength={6} value={form.systemMpin}
                        onChange={e => f(e.target.value.replace(/\D/g, '').slice(0, 6), 'systemMpin')} placeholder="e.g. 1234" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <Separator />
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? 'Saving...' : editMember ? 'Update' : 'Add'} Employee
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
