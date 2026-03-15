import { useState } from "react";
import { Save, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";

export default function Settings() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || "", avatar: user?.avatar || "" });
  const [password, setPassword] = useState({ current: "", newPass: "", confirm: "" });
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: "", text: "" }), 3000);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/auth/profile", { name: profile.name, avatar: profile.avatar });
      showMsg("success", "Profile updated successfully!");
    } catch (err) {
      showMsg("error", err.response?.data?.message || "Error updating profile");
    } finally {
      setSaving(false);
    }
  };

  const cafe = {
    name: "Konoha Cafe",
    tagline: "Anime-Inspired Dining Experience",
    address: "Dehradun, Uttarakhand, India",
    phone: "+91 135-KONOHA",
    gst: "05AABCU9603R1ZX",
    taxRate: "5% GST",
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 text-sm mt-0.5">Manage your account and cafe settings</p>
      </div>

      {/* Message Banner */}
      {msg.text && (
        <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border animate-slide-in ${msg.type === "success" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
          <AlertCircle size={14} />
          {msg.text}
        </div>
      )}

      {/* Profile */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Admin Profile</h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 bg-orange-500/10 border border-orange-500/20 rounded-full flex items-center justify-center text-2xl">
              {profile.avatar || "👤"}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{user?.name}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.role} • {user?.email}</p>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Display Name</label>
            <input className="input" value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Avatar Emoji</label>
            <input className="input" placeholder="e.g. 🍜" value={profile.avatar}
              onChange={(e) => setProfile({ ...profile, avatar: e.target.value })} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
            <Save size={14} />{saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>

      {/* Cafe Info */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Cafe Information</h2>
        <div className="space-y-3">
          {[
            { label: "Cafe Name", value: cafe.name },
            { label: "Tagline", value: cafe.tagline },
            { label: "Address", value: cafe.address },
            { label: "Phone", value: cafe.phone },
            { label: "GST Number", value: cafe.gst },
            { label: "Tax Rate", value: cafe.taxRate },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-[#e5e7e0] last:border-0">
              <span className="text-xs text-gray-400">{label}</span>
              <span className="text-sm text-gray-700 font-medium">{value}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-4">Contact your system administrator to update cafe information.</p>
      </div>

      {/* System Info */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-white mb-4">System Info</h2>
        <div className="space-y-2">
          {[
            { label: "Version", value: "ServeOS v1.0.0" },
            { label: "Tech Stack", value: "React + Node.js + MongoDB" },
            { label: "Realtime", value: "Socket.io" },
            { label: "Payments", value: "Razorpay Integration" },
            { label: "Database", value: "MongoDB Atlas / Local" },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-[#e5e7e0] last:border-0">
              <span className="text-xs text-gray-400">{label}</span>
              <span className="text-xs text-orange-400 font-mono">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card p-6 border-red-500/20">
        <h2 className="text-sm font-semibold text-red-400 mb-4 flex items-center gap-2">
          <AlertCircle size={14} /> Danger Zone
        </h2>
        <p className="text-xs text-gray-400 mb-4">These actions are irreversible. Proceed with caution.</p>
        <div className="flex gap-3">
          <button className="text-xs px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors">
            Clear Today's Orders
          </button>
          <button className="text-xs px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors">
            Reset All Tables
          </button>
        </div>
      </div>
    </div>
  );
}
