import { useState, useEffect } from 'react';
import { X, AlertCircle, KeyRound, AlertTriangle, ShieldX, UserX, UserMinus, ShieldAlert } from 'lucide-react';
import Modal from '../ui/Modal';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
import { cn } from '@/lib/utils';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ROLES = ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'];
const SYSTEM_ROLES = ['chef', 'counter', 'admin'];

export default function EditEmployeeModal({ isOpen, onClose, onSuccess, employees, initialData }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (initialData && isOpen) {
      setConfirmDelete(false);
      const hasLinkedUser = !!initialData.userId;
      setForm({
        name: initialData.name || '',
        phone: initialData.phone || '',
        email: initialData.email || '',
        role: initialData.role || 'waiter',
        salary: initialData.salary || '',
        notes: initialData.notes || '',
        systemAccess: hasLinkedUser,
        systemEmail: initialData.userId?.email || '',
        systemPassword: '',
        systemRole: initialData.userId?.role || 'chef',
        systemMpin: '',
        isActive: initialData.isActive ?? true,
      });
      setErrors({});
    }
  }, [initialData, isOpen]);

  // Dirty check
  const isDirty = form && initialData && (
    form.name !== initialData.name ||
    form.phone !== initialData.phone ||
    form.email !== (initialData.email || '') ||
    form.role !== initialData.role ||
    String(form.salary) !== String(initialData.salary || '') ||
    form.notes !== (initialData.notes || '') ||
    form.systemAccess !== !!initialData.userId ||
    form.systemEmail !== (initialData.userId?.email || '') ||
    form.systemRole !== (initialData.userId?.role || 'chef') ||
    form.systemMpin !== '' ||
    form.systemPassword !== '' ||
    form.isActive !== (initialData.isActive ?? true)
  );

  if (!isOpen || !form) return null;

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const handlePhone = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    f(digits, 'phone');
    const isDup = digits.length === 10 && employees.some(m => m.phone === digits && m._id !== initialData._id);
    setErrors(prev => ({ ...prev, phone: digits.length < 10 && digits ? 'Must be exactly 10 digits' : isDup ? 'Phone already registered' : null }));
  };

  const handleEmail = (val) => {
    f(val, 'email');
    const isDup = val && employees.some(m => m.email?.toLowerCase() === val.toLowerCase() && m._id !== initialData._id);
    setErrors(prev => ({ ...prev, email: isDup ? 'Email already registered' : null }));
  };

  const handleSysEmail = (val) => {
    f(val, 'systemEmail');
    const isDup = val && employees.some(m => m.userId?.email?.toLowerCase() === val.toLowerCase() && m._id !== initialData._id);
    setErrors(prev => ({ ...prev, systemEmail: isDup ? 'System email already in use' : null }));
  };

  const handleMpin = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 6);
    f(digits, 'systemMpin');
    setErrors(prev => ({ ...prev, systemMpin: digits && digits.length < 4 ? 'MPIN needs 4–6 digits' : null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isDirty) return;

    const gate = {};
    if (form.phone.length !== 10) gate.phone = 'Must be exactly 10 digits';
    else if (employees.some(m => m.phone === form.phone && m._id !== initialData._id)) gate.phone = 'Phone already registered';
    
    if (form.email && employees.some(m => m.email?.toLowerCase() === form.email.toLowerCase() && m._id !== initialData._id)) gate.email = 'Email already registered';
    
    if (form.systemAccess) {
      if (form.systemMpin && (form.systemMpin.length < 4 || form.systemMpin.length > 6)) gate.systemMpin = 'MPIN must be 4–6 digits';
      if (form.systemEmail && employees.some(m => m.userId?.email?.toLowerCase() === form.systemEmail.toLowerCase() && m._id !== initialData._id)) gate.systemEmail = 'System email already in use';
    }

    if (Object.keys(gate).length > 0 || Object.values(errors).some(Boolean)) {
      setErrors(prev => ({ ...prev, ...gate }));
      toast.error('Please fix the highlighted errors');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form, salary: Number(form.salary) };
      if (!form.systemAccess) {
        payload.systemAccess = false;
        delete payload.systemEmail;
        delete payload.systemPassword;
        delete payload.systemRole;
        delete payload.systemMpin;
      } else {
        payload.systemAccess = true;
      }
      
      await api.put(`/employees/${initialData._id}`, payload);
      toast.success('Employee updated');
      onSuccess();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await api.delete(`/employees/${initialData._id}`);
      toast.success('Employee permanently removed');
      onSuccess();
    } catch { 
      toast.error('Failed to delete employee'); 
      setSaving(false); 
    }
  };

  // Danger zone reset MPIN just clears it in local form and prompts to save.
  const handleResetMpin = () => {
    f('', 'systemMpin');
    toast('MPIN cleared. Set a new one and Save to apply.', { icon: 'ℹ️' });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Edit ${initialData?.name || 'Employee'}`} size="md" className="border-t-4 border-t-slate-700">
      <form onSubmit={handleSubmit} className="space-y-5 px-1 py-2">
        <div>
          <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Full Name *</label>
          <Input 
            value={form.name} 
            onChange={e => f(e.target.value, 'name')} 
            required 
            placeholder="e.g. Kakashi Hatake" 
            className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Mobile Number *</label>
            <Input
              value={form.phone}
              onChange={e => handlePhone(e.target.value)}
              required
              inputMode="numeric"
              placeholder="e.g. 9876543210"
              className={cn(
                "w-full text-sm font-semibold bg-[#f8faf8] border rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500",
                errors.phone ? 'border-red-400 focus:ring-red-400/20' : 'border-[#dde4e1]'
              )}
            />
            {errors.phone && (
              <p className="text-[10px] font-bold text-red-500 mt-1.5 flex items-center gap-1 opacity-90 ml-1"><AlertCircle size={10} />{errors.phone}</p>
            )}
          </div>
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Email</label>
            <Input
              type="email"
              value={form.email}
              onChange={e => handleEmail(e.target.value)}
              placeholder="ninja@konoha.com"
              className={cn(
                "w-full text-sm font-semibold bg-[#f8faf8] border rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500",
                errors.email ? 'border-red-400 focus:ring-red-400/20' : 'border-[#dde4e1]'
              )}
            />
            {errors.email && (
              <p className="text-[10px] font-bold text-red-500 mt-1.5 flex items-center gap-1 opacity-90 ml-1"><AlertCircle size={10} />{errors.email}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Job Role *</label>
            <select
              className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
              value={form.role} onChange={e => f(e.target.value, 'role')}>
              {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Salary <span className="lowercase font-medium opacity-70 tracking-normal">(₹/mo)</span></label>
            <Input type="number" value={form.salary} onChange={e => f(e.target.value, 'salary')} placeholder="25000" 
              className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Private Notes</label>
          <textarea
            className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500 resize-none h-20"
            value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Any additional HR notes..." />
        </div>

        {/* System Access block identical logic but slate styled */}
        <div className="bg-[#f1f4f2] p-5 rounded-2xl space-y-4 border border-[#e5e7e0]">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={form.systemAccess}
              onChange={e => f(e.target.checked, 'systemAccess')}
              className="w-5 h-5 rounded-md border-[#acb3b1] text-slate-700 focus:ring-slate-700 cursor-pointer transition-all"
            />
            <div className="flex items-center gap-2 flex-1">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm border border-[#e5e7e0] shrink-0">
                <KeyRound size={14} className="text-slate-700" />
              </div>
              <div className="flex-1">
                <span className="text-sm font-bold text-[#2d3432]">System Access</span>
              </div>
            </div>
          </label>
          
          {form.systemAccess && (
            <div className="space-y-4 pt-4 border-t border-[#dde4e1] animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Account Email *</label>
                  <Input
                    type="email"
                    value={form.systemEmail}
                    onChange={e => handleSysEmail(e.target.value)}
                    required
                    className={cn(
                      "w-full text-sm font-semibold bg-white border rounded-xl px-4 py-2.5 outline-none transition-all focus:ring-2 focus:ring-slate-400/20",
                      errors.systemEmail ? 'border-red-400' : 'border-[#dde4e1]'
                    )}
                  />
                  {errors.systemEmail && (
                    <p className="text-[10px] font-bold text-red-500 mt-1 ml-1 flex items-center gap-1 opacity-90"><AlertCircle size={10} />{errors.systemEmail}</p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">{initialData.userId ? 'Change Password' : 'New Password *'}</label>
                  <Input type="password" value={form.systemPassword} onChange={e => f(e.target.value, 'systemPassword')}
                    required={!initialData.userId} placeholder={initialData.userId ? '(Unchanged)' : 'Min 6 chars'}
                    className="w-full text-sm font-semibold bg-white border border-[#dde4e1] rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Software Role *</label>
                  <select
                    className="w-full text-sm font-semibold bg-white border border-[#dde4e1] rounded-xl px-4 py-2.5 outline-none transition-all focus:ring-2 focus:ring-slate-400/20 focus:border-slate-500"
                    value={form.systemRole} onChange={e => f(e.target.value, 'systemRole')}>
                    {SYSTEM_ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                  </select>
                </div>
                {form.systemRole === 'counter' && (
                  <div>
                    <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">MPIN (4–6 digits)</label>
                    <Input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.systemMpin}
                      onChange={e => handleMpin(e.target.value)}
                      placeholder={initialData.userId ? 'Type to overwrite' : 'e.g. 1234'}
                      className={cn(
                        "w-full text-sm font-semibold bg-white border rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-slate-400/20",
                        errors.systemMpin ? 'border-red-400' : 'border-[#dde4e1]'
                      )}
                    />
                    {errors.systemMpin && (
                       <p className="text-[10px] font-bold text-red-500 mt-1 ml-1 flex items-center gap-1 opacity-90"><AlertCircle size={10} />{errors.systemMpin}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="mt-8 border border-red-200 bg-[#fff5f5] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 mb-4">
            <ShieldAlert size={16} />
            <h4 className="text-xs font-bold uppercase tracking-wider">Danger Zone</h4>
          </div>
          
          <div className="space-y-3">
            {/* Status Toggle */}
            <div className="flex items-center justify-between bg-white border border-red-100 rounded-xl p-3">
              <div>
                <p className="text-sm font-bold text-gray-900">Deactivate Account</p>
                <p className="text-[10px] font-medium text-gray-500 mt-0.5">Revoke access, but keep history</p>
              </div>
              <button type="button" onClick={() => f(!form.isActive, 'isActive')}
                className={cn("px-4 py-1.5 rounded-lg text-xs font-bold transition-all border",
                  form.isActive ? "bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100" : "bg-green-50 text-green-600 border-green-200 hover:bg-green-100"
                )}>
                {form.isActive ? 'Deactivate' : 'Re-activate'}
              </button>
            </div>

            {/* Reset MPIN */}
            <div className="flex items-center justify-between bg-white border border-red-100 rounded-xl p-3">
              <div>
                <p className="text-sm font-bold text-gray-900">Reset MPIN</p>
                <p className="text-[10px] font-medium text-gray-500 mt-0.5">Clear the employee's login PIN</p>
              </div>
              <button type="button" onClick={handleResetMpin} disabled={!form.systemAccess || form.systemRole !== 'counter'}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 transition-all disabled:opacity-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:border-transparent">
                Clear PIN
              </button>
            </div>

             {/* Delete */}
             <div className="flex items-center justify-between bg-white border border-red-100 rounded-xl p-3">
              <div>
                <p className="text-sm font-bold text-red-600">Delete Permanently</p>
                <p className="text-[10px] font-medium text-gray-500 mt-0.5">This action is irreversible.</p>
              </div>
              {!confirmDelete ? (
                <button type="button" onClick={() => setConfirmDelete(true)} className="px-4 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-all shadow-[0_2px_8px_rgba(220,38,38,0.2)]">
                  Delete
                </button>
              ) : (
                <div className="flex items-center gap-1.5 animate-fade-in">
                  <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[10px] font-bold rounded-lg transition-colors">
                    Cancel
                  </button>
                  <button type="button" onClick={handleDelete} disabled={saving} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold rounded-lg transition-all shadow-[0_2px_8px_rgba(220,38,38,0.3)]">
                    {saving ? 'Deleting...' : 'Confirm'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <Separator className="bg-[#dde4e1]" />

        <div className="flex gap-3 pt-4 pb-4">
          <button type="button" onClick={onClose} 
            className="flex-1 bg-[#f8faf8] hover:bg-[#eaefec] border border-[#dde4e1] text-[#2d3432] font-bold py-3.5 rounded-xl transition-all active:scale-95 text-sm shadow-sm">
            Cancel
          </button>
          <button type="submit" disabled={saving || !isDirty} 
            className="flex-[2] bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl transition-all shadow-[0_4px_16px_rgba(15,23,42,0.2)] active:scale-95 disabled:opacity-50 disabled:shadow-none disabled:active:scale-100 text-sm flex items-center justify-center gap-2">
            {saving ? <div className="w-4 h-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" /> : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
