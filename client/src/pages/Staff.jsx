import { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, Trash2, X, RefreshCw, Search, Phone, Mail, UserCheck, UserX } from "lucide-react";
import api from "../utils/api";

const ROLES = ["waiter", "chef", "manager", "cashier", "host", "cleaner"];
const SHIFTS = ["morning", "evening", "night", "full"];
const ROLE_COLORS = {
  manager: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  chef: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  waiter: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  cashier: "text-green-400 bg-green-500/10 border-green-500/20",
  host: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  cleaner: "text-gray-500 bg-slate-500/10 border-slate-500/20",
};

const AVATARS = ["🧑‍🍳", "👨‍🍳", "👩‍🍳", "🧑‍💼", "👮", "🦸", "🧙", "👩‍💼"];

function StaffModal({ member, onSave, onClose }) {
  const [form, setForm] = useState(
    member || { name: "", email: "", phone: "", role: "waiter", shift: "morning", salary: "", isActive: true }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, salary: Number(form.salary) });
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving staff");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md p-6 animate-slide-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">{member ? "Edit Staff" : "Add Staff Member"}</h2>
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
              <input type="email" className="input" value={form.email || ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Role *</label>
              <select className="input" value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r} className="bg-gray-50 capitalize">{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Shift</label>
              <select className="input" value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                {SHIFTS.map((s) => (
                  <option key={s} value={s} className="bg-gray-50 capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Salary (₹/month)</label>
            <input type="number" className="input" value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? "Saving..." : member ? "Update" : "Add Staff"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StaffCard({ member, onEdit, onDelete, onToggle }) {
  const roleColor = ROLE_COLORS[member.role] || ROLE_COLORS.cleaner;
  const avatar = AVATARS[member.name.charCodeAt(0) % AVATARS.length];
  const joinDate = new Date(member.joinDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <div className={`card p-4 space-y-3 ${!member.isActive ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-xl border border-[#e5e7e0]">
            {avatar}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">{member.name}</h3>
            <span className={`text-xs capitalize px-2 py-0.5 rounded-full border ${roleColor}`}>
              {member.role}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(member)} className="btn-ghost p-1.5"><Edit2 size={12} /></button>
          <button onClick={() => onDelete(member._id)} className="btn-ghost p-1.5 text-red-400"><Trash2 size={12} /></button>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-gray-400">
        <div className="flex items-center gap-2">
          <Phone size={11} />
          <span>{member.phone}</span>
        </div>
        {member.email && (
          <div className="flex items-center gap-2">
            <Mail size={11} />
            <span className="truncate">{member.email}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="capitalize">⏰ {member.shift} shift</span>
          {member.salary > 0 && <span className="text-orange-400 font-medium">₹{member.salary.toLocaleString("en-IN")}/mo</span>}
        </div>
        <div className="text-gray-500">Joined {joinDate}</div>
      </div>

      <div className="pt-2 border-t border-[#e5e7e0]">
        <button onClick={() => onToggle(member._id)}
          className={`flex items-center gap-1.5 text-xs transition-colors ${member.isActive ? "text-green-400" : "text-gray-400"}`}>
          {member.isActive ? <UserCheck size={13} /> : <UserX size={13} />}
          {member.isActive ? "Active" : "Inactive"}
        </button>
      </div>
    </div>
  );
}

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editMember, setEditMember] = useState(null);

  const fetchStaff = useCallback(async () => {
    try {
      const res = await api.get("/staff");
      setStaff(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  const handleSave = async (form) => {
    if (editMember) {
      await api.put(`/staff/${editMember._id}`, form);
    } else {
      await api.post("/staff", form);
    }
    fetchStaff();
  };

  const handleDelete = async (id) => {
    if (!confirm("Remove this staff member?")) return;
    await api.delete(`/staff/${id}`);
    fetchStaff();
  };

  const handleToggle = async (id) => {
    await api.patch(`/staff/${id}/toggle`);
    fetchStaff();
  };

  const filtered = staff.filter((m) => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
    const matchRole = roleFilter === "all" || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const roleCounts = Object.fromEntries(ROLES.map((r) => [r, staff.filter((m) => m.role === r).length]));
  const activeCount = staff.filter((m) => m.isActive).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Staff</h1>
          <p className="text-gray-400 text-sm mt-0.5">{staff.length} members · {activeCount} active</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchStaff} className="btn-secondary"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => { setEditMember(null); setShowModal(true); }} className="btn-primary">
            <Plus size={14} />Add Staff
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setRoleFilter("all")}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${roleFilter === "all" ? "bg-green-100 text-green-700 border-green-200" : "text-gray-500 border-[#e5e7e0]"}`}>
            All ({staff.length})
          </button>
          {ROLES.map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all capitalize ${roleFilter === r ? "bg-green-100 text-green-700 border-green-200" : "text-gray-500 border-[#e5e7e0]"}`}>
              {r} ({roleCounts[r]})
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-8 w-48" placeholder="Search staff..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">No staff found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((member) => (
            <StaffCard key={member._id} member={member}
              onEdit={(m) => { setEditMember(m); setShowModal(true); }}
              onDelete={handleDelete} onToggle={handleToggle} />
          ))}
        </div>
      )}

      {showModal && (
        <StaffModal member={editMember} onSave={handleSave}
          onClose={() => { setShowModal(false); setEditMember(null); }} />
      )}
    </div>
  );
}
