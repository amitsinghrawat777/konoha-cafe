import { useState } from 'react';
import { X, AlertCircle, KeyRound } from 'lucide-react';
import Modal from '../ui/Modal';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
import { cn } from '@/lib/utils';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ROLES = ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'];
const SYSTEM_ROLES = ['chef', 'counter', 'admin'];
const defaultForm = { name: '', phone: '', email: '', role: 'waiter', salary: '', notes: '', systemAccess: false, systemEmail: '', systemPassword: '', systemRole: 'chef', systemMpin: '' };

export default function AddEmployeeModal({ isOpen, onClose, onSuccess, employees }) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const f = (v, key) => setForm(prev => ({ ...prev, [key]: v }));

  const handlePhone = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    f(digits, 'phone');
    const isDup = digits.length === 10 && employees.some(m => m.phone === digits);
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
    const isDup = val && employees.some(m => m.email?.toLowerCase() === val.toLowerCase());
    setErrors(prev => ({ ...prev, email: isDup ? 'Email already registered' : null }));
  };

  const handleSysEmail = (val) => {
    f(val, 'systemEmail');
    const isDup = val && employees.some(m => m.userId?.email?.toLowerCase() === val.toLowerCase());
    setErrors(prev => ({ ...prev, systemEmail: isDup ? 'System email already in use' : null }));
  };

  const handleMpin = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 6);
    f(digits, 'systemMpin');
    setErrors(prev => ({
      ...prev,
      systemMpin: digits && digits.length < 4 ? 'MPIN needs 4–6 digits' : null,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const gate = {};
    if (form.phone.length !== 10) gate.phone = 'Must be exactly 10 digits';
    else if (employees.some(m => m.phone === form.phone)) gate.phone = 'Phone number already registered';
    if (form.email && employees.some(m => m.email?.toLowerCase() === form.email.toLowerCase())) gate.email = 'Email already registered';
    
    if (form.systemAccess) {
      if (form.systemMpin && (form.systemMpin.length < 4 || form.systemMpin.length > 6)) gate.systemMpin = 'MPIN must be 4–6 digits';
      if (form.systemEmail && employees.some(m => m.userId?.email?.toLowerCase() === form.systemEmail.toLowerCase())) gate.systemEmail = 'System email already in use';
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
        delete payload.systemEmail;
        delete payload.systemPassword;
        delete payload.systemRole;
        delete payload.systemMpin;
      }
      await api.post('/employees', payload);
      toast.success('Employee added');
      setForm(defaultForm);
      onSuccess();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Employee" size="md">
      <form onSubmit={handleSubmit} className="space-y-5 px-1 py-2">
        <div>
          <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Full Name *</label>
          <Input 
            value={form.name} 
            onChange={e => f(e.target.value, 'name')} 
            required 
            placeholder="e.g. Kakashi Hatake" 
            className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25]"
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
                "w-full text-sm font-semibold bg-[#f8faf8] border rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25]",
                errors.phone ? 'border-red-400 focus:ring-red-400/20' : 'border-[#dde4e1]'
              )}
            />
            {errors.phone && (
              <p className="text-[10px] font-bold text-red-500 mt-1.5 flex items-center gap-1 opacity-90 ml-1">
                <AlertCircle size={10} />{errors.phone}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Email <span className="lowercase font-medium opacity-70 tracking-normal">(optional)</span></label>
            <Input
              type="email"
              value={form.email}
              onChange={e => handleEmail(e.target.value)}
              placeholder="ninja@konoha.com"
              className={cn(
                "w-full text-sm font-semibold bg-[#f8faf8] border rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25]",
                errors.email ? 'border-red-400 focus:ring-red-400/20' : 'border-[#dde4e1]'
              )}
            />
            {errors.email && (
              <p className="text-[10px] font-bold text-red-500 mt-1.5 flex items-center gap-1 opacity-90 ml-1">
                <AlertCircle size={10} />{errors.email}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Job Role *</label>
            <div className="relative">
              <select
                className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl pl-4 pr-10 py-3 outline-none transition-all focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25] appearance-none"
                value={form.role} onChange={e => f(e.target.value, 'role')}>
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#acb3b1]">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Salary <span className="lowercase font-medium opacity-70 tracking-normal">(₹/mo)</span></label>
            <Input type="number" value={form.salary} onChange={e => f(e.target.value, 'salary')} placeholder="25000" 
              className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Private Notes</label>
          <textarea
             className="w-full text-sm font-semibold bg-[#f8faf8] border border-[#dde4e1] rounded-xl px-4 py-3 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20 focus:border-[#1c6d25] resize-none h-20"
            value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Any additional HR notes..." />
        </div>

        <Separator className="bg-[#dde4e1]/70" />

        {/* System Access */}
        <div className="bg-[#f1f4f2] p-5 rounded-2xl space-y-4 border border-[#e5e7e0]">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative flex items-center justify-center">
              <input
                type="checkbox"
                checked={form.systemAccess}
                onChange={e => f(e.target.checked, 'systemAccess')}
                className="w-5 h-5 rounded-md border-[#acb3b1] text-[#1c6d25] focus:ring-[#1c6d25] cursor-pointer transition-all"
              />
            </div>
            <div className="flex items-center gap-2 flex-1">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm border border-[#e5e7e0] shrink-0">
                <KeyRound size={14} className="text-[#1c6d25]" />
              </div>
              <div className="flex-1">
                <span className="text-sm font-bold text-[#2d3432]">System Access</span>
                <p className="text-[10px] sm:text-xs font-medium text-[#59615f]">Allow employee to login to POS suite</p>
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
                    placeholder="user@konoha.com"
                    className={cn(
                      "w-full text-sm font-semibold bg-white border rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20",
                      errors.systemEmail ? 'border-red-400' : 'border-[#dde4e1]'
                    )}
                  />
                  {errors.systemEmail && (
                    <p className="text-[10px] font-bold text-red-500 mt-1 ml-1 flex items-center gap-1 opacity-90"><AlertCircle size={10} />{errors.systemEmail}</p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">New Password *</label>
                  <Input type="password" value={form.systemPassword} onChange={e => f(e.target.value, 'systemPassword')}
                    required placeholder="Min 6 characters" 
                    className="w-full text-sm font-semibold bg-white border border-[#dde4e1] rounded-xl px-4 py-2.5 outline-none transition-all focus:ring-2 focus:ring-[#1c6d25]/20" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-[#59615f] uppercase tracking-wider mb-1.5 block ml-1">Software Role *</label>
                  <div className="relative">
                    <select
                      className="w-full text-sm font-semibold bg-white border border-[#dde4e1] rounded-xl pl-4 pr-10 py-2.5 outline-none transition-all focus:ring-2 focus:ring-[#1c6d25]/20 appearance-none"
                      value={form.systemRole} onChange={e => f(e.target.value, 'systemRole')}>
                      {SYSTEM_ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#acb3b1]">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                  </div>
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
                      placeholder="e.g. 1234"
                      className={cn(
                        "w-full text-sm font-semibold bg-white border rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-[#acb3b1] focus:ring-2 focus:ring-[#1c6d25]/20",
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

        <div className="flex gap-3 pt-3 pb-4">
          <button type="button" onClick={onClose} 
            className="flex-1 bg-[#f8faf8] hover:bg-[#eaefec] border border-[#dde4e1] text-[#2d3432] font-bold py-3.5 rounded-xl transition-all active:scale-95 text-sm shadow-sm">
            Cancel
          </button>
          <button type="submit" disabled={saving} 
            className="flex-[2] bg-[#1c6d25] hover:bg-[#005c15] text-white font-bold py-3.5 rounded-xl transition-all shadow-[0_4px_16px_rgba(28,109,37,0.2)] active:scale-95 disabled:opacity-60 disabled:active:scale-100 text-sm flex items-center justify-center gap-2">
            {saving ? <div className="w-4 h-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" /> : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
