import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, X, RefreshCw, Search, Phone, Mail, UserCheck, UserX } from 'lucide-react';
import api from '../utils/api';

const ROLES = ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'];

const ROLE_COLORS = {
  manager:   'text-purple-400 bg-purple-500/10 border-purple-500/20',
  chef:      'text-orange-400 bg-orange-500/10 border-orange-500/20',
  waiter:    'text-blue-400   bg-blue-500/10   border-blue-500/20',
  bartender: 'text-pink-400   bg-pink-500/10   border-pink-500/20',
  host:      'text-teal-400   bg-teal-500/10   border-teal-500/20',
  cashier:   'text-green-400  bg-green-500/10  border-green-500/20',
  delivery:  'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
};

const AVATARS = ['🧑‍🍳', '👨‍🍳', '👩‍🍳', '🧑‍💼', '👮', '🦸', '🧙', '👩‍💼'];

function EmployeeModal({ employee, onSave, onClose }) {
  const [form, setForm] = useState(
    employee || { name: '', email: '', phone: '', role: 'waiter', salary: '', notes: '' }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, salary: Number(form.salary) });
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving employee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md p-6 animate-slide-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">
            {employee ? 'Edit Employee' : 'Add Employee'}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Full Name *</label>
            <input className="input" required value={form.name} placeholder="e.g. Kakashi Hatake"
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Phone *</label>
              <input className="input" required value={form.phone} placeholder="9876543210"
                onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
              <input type="email" className="input" value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Role *</label>
              <select className="input" value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r} className="bg-gray-50 capitalize">
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Salary (₹/mo)</label>
              <input type="number" className="input" value={form.salary} placeholder="25000"
                onChange={(e) => setForm({ ...form, salary: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes || ''}
              placeholder="Any additional notes..."
              onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? 'Saving...' : employee ? 'Update' : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EmployeeCard({ employee, onEdit, onDelete }) {
  const roleColor = ROLE_COLORS[employee.role] || ROLE_COLORS.waiter;
  const avatar    = AVATARS[employee.name.charCodeAt(0) % AVATARS.length];
  const joinDate  = new Date(employee.joinDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className={`card p-4 space-y-3 ${!employee.isActive ? 'opacity-50' : ''}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-xl border border-[#e5e7e0]">
            {avatar}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">{employee.name}</h3>
            <span className={`text-xs capitalize px-2 py-0.5 rounded-full border ${roleColor}`}>
              {employee.role}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(employee)} className="btn-ghost p-1.5"><Edit2 size={12} /></button>
          <button onClick={() => onDelete(employee._id)} className="btn-ghost p-1.5 text-red-400 hover:text-red-300">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-gray-400">
        <div className="flex items-center gap-2"><Phone size={11} /><span>{employee.phone}</span></div>
        {employee.email && (
          <div className="flex items-center gap-2"><Mail size={11} /><span className="truncate">{employee.email}</span></div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Joined {joinDate}</span>
          {employee.salary > 0 && (
            <span className="text-orange-400 font-medium">₹{employee.salary.toLocaleString('en-IN')}/mo</span>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#e5e7e0]">
        <div className={`flex items-center gap-1.5 text-xs ${employee.isActive ? 'text-green-400' : 'text-gray-400'}`}>
          {employee.isActive ? <UserCheck size={13} /> : <UserX size={13} />}
          {employee.isActive ? 'Active' : 'Inactive'}
        </div>
      </div>
    </div>
  );
}

export default function Employees() {
  const [employees,   setEmployees]   = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [roleFilter,  setRoleFilter]  = useState('all');
  const [showModal,   setShowModal]   = useState(false);
  const [editMember,  setEditMember]  = useState(null);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const handleSave = async (form) => {
    if (editMember) {
      await api.put(`/employees/${editMember._id}`, form);
    } else {
      await api.post('/employees', form);
    }
    fetchEmployees();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this employee?')) return;
    await api.delete(`/employees/${id}`);
    fetchEmployees();
  };

  const filtered = employees.filter((m) => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
    const matchRole   = roleFilter === 'all' || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const roleCounts  = Object.fromEntries(ROLES.map((r) => [r, employees.filter((m) => m.role === r).length]));
  const activeCount = employees.filter((m) => m.isActive).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Employees</h1>
          <p className="text-gray-400 text-sm mt-0.5">{employees.length} members · {activeCount} active</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchEmployees} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => { setEditMember(null); setShowModal(true); }} className="btn-primary">
            <Plus size={14} />Add Employee
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setRoleFilter('all')}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${roleFilter === 'all' ? 'bg-green-100 text-green-700 border-green-200' : 'text-gray-500 border-[#e5e7e0]'}`}>
            All ({employees.length})
          </button>
          {ROLES.map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all capitalize ${roleFilter === r ? 'bg-green-100 text-green-700 border-green-200' : 'text-gray-500 border-[#e5e7e0]'}`}>
              {r} ({roleCounts[r]})
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-8 w-48" placeholder="Search..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">No employees found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((member) => (
            <EmployeeCard
              key={member._id}
              employee={member}
              onEdit={(m) => { setEditMember(m); setShowModal(true); }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showModal && (
        <EmployeeModal
          employee={editMember}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditMember(null); }}
        />
      )}
    </div>
  );
}
