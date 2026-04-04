import { useEffect, useMemo, useState } from 'react';
import {
  AtSign,
  Camera,
  CheckCircle2,
  LogIn,
  Mail,
  Pencil,
  Phone,
  UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const deviceLabel = (entry = {}) => {
  if (entry.browser || entry.os) {
    return `${entry.browser || 'Unknown Browser'} on ${entry.os || 'Unknown OS'}`;
  }
  if (entry.device) return entry.device;
  if (entry.userAgent) return entry.userAgent;
  return 'Unknown device';
};

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '' });

  const [recentLogins, setRecentLogins] = useState([]);
  const [loadingLogins, setLoadingLogins] = useState(false);
  const [historyUnavailable, setHistoryUnavailable] = useState(false);

  useEffect(() => {
    setProfile(user || null);
  }, [user]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      try {
        const res = await api.get('/auth/me');
        const data = res.data?.user || null;
        if (active && data) {
          setProfile(data);
          updateUser(data);
          setEditForm({
            name: data.name || '',
            phone: data.phone || '',
          });
        }
      } catch {
        if (active) {
          setEditForm({
            name: user?.name || '',
            phone: user?.phone || '',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLoadingLogins(false);
    setRecentLogins([]);
    setHistoryUnavailable(true);
  }, []);

  const displayName = profile?.name || '—';
  const username = profile?.username || profile?.email?.split('@')[0] || '—';
  const email = profile?.email || '—';
  const phone = profile?.phone || '—';
  const isEmailVerified = Boolean(profile?.emailVerified);
  const initials = (displayName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U';

  const loginItems = useMemo(() => {
    if (!Array.isArray(recentLogins)) return [];
    return recentLogins.map((entry, idx) => ({
      id: entry.id || entry._id || `${idx}`,
      device: deviceLabel(entry),
      time: formatDateTime(entry.loggedAt || entry.createdAt || entry.date),
    }));
  }, [recentLogins]);

  const openEdit = () => {
    setEditForm({
      name: displayName === '—' ? '' : displayName,
      phone: phone === '—' ? '' : phone,
    });
    setIsEditOpen(true);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
      };

      const res = await api.put('/auth/profile', payload);
      const updated = res.data?.user || { ...profile, ...payload };

      setProfile(updated);
      updateUser(updated);
      setIsEditOpen(false);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">User Profile</h1>
        <p className="text-xs text-gray-500 mt-1">Home &gt; Accounts and Configurations &gt; User Profile</p>
      </div>

      <div className="bg-[#0f1217] border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="h-32 bg-gradient-to-r from-purple-600 via-blue-500 to-cyan-400" />

        <div className="px-6 pb-6 -mt-14">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div className="flex items-end gap-4 min-w-0">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full border-4 border-[#0f1217] bg-gradient-to-br from-cyan-500 to-blue-500 text-white text-4xl font-semibold flex items-center justify-center">
                    {initials}
                  </div>
                  <button
                    type="button"
                    className="absolute -right-1 -bottom-1 w-8 h-8 rounded-full bg-gray-200 text-gray-700 border-2 border-[#0f1217] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Upload profile image"
                  >
                    <Camera size={14} />
                  </button>
                </div>

                <div className="min-w-0 pb-1">
                  <h2 className="text-3xl font-bold text-white truncate">{displayName}</h2>
                  <div className="flex items-center gap-1.5 mt-1">
                    <AtSign size={13} className="text-gray-300" />
                    <p className="text-sm font-medium text-gray-200 truncate">{username}</p>
                  </div>
                </div>
              </div>

              <Button onClick={openEdit} variant="secondary" className="h-8 px-4 text-xs font-semibold self-start md:self-auto">
                <Pencil size={12} className="mr-1.5" />
                Edit Profile
              </Button>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 text-xs text-gray-300">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg w-fit">
                <Mail size={13} className="text-gray-400" />
                <span>{email}</span>
                {isEmailVerified && <CheckCircle2 size={13} className="text-green-500" />}
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg w-fit">
                <Phone size={13} className="text-gray-400" />
                <span>{phone}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#0f1217] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-gray-300">
              <UserRound size={15} />
            </span>
            <h3 className="text-2xl font-semibold text-gray-100">Personal Information</h3>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="h-44 flex items-center justify-center">
                <div className="w-7 h-7 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <p className="text-[11px] tracking-[0.1em] uppercase text-gray-500">Full Name</p>
                  <p className="text-base text-gray-100 font-medium mt-1">{displayName}</p>
                </div>

                <div>
                  <p className="text-[11px] tracking-[0.1em] uppercase text-gray-500">Username</p>
                  <p className="text-base text-gray-100 font-medium mt-1">{username}</p>
                </div>

                <div>
                  <p className="text-[11px] tracking-[0.1em] uppercase text-gray-500">Email Address</p>
                  <div className="mt-1 inline-flex items-center gap-1.5">
                    <p className="text-base text-gray-100 font-medium">{email}</p>
                    {isEmailVerified && <CheckCircle2 size={14} className="text-green-500" />}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] tracking-[0.1em] uppercase text-gray-500">Phone Number</p>
                  <p className="text-base text-gray-100 font-medium mt-1">{phone}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-[#0f1217] border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-gray-300">
              <LogIn size={15} />
            </span>
            <h3 className="text-2xl font-semibold text-gray-100">Recent Logins</h3>
          </div>

          <div className="p-5 space-y-3 max-h-[330px] overflow-y-auto">
            {loadingLogins && (
              <div className="h-28 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {!loadingLogins && loginItems.length > 0 && loginItems.map((entry) => (
              <div key={entry.id} className="pb-3 border-b border-gray-800 last:border-0 last:pb-0">
                <p className="text-sm font-medium text-gray-100">{entry.device}</p>
                <p className="text-xs text-gray-500 mt-0.5">{entry.time}</p>
              </div>
            ))}

            {!loadingLogins && loginItems.length === 0 && (
              <div className="text-sm text-gray-400">
                {historyUnavailable
                  ? 'Recent login history is not available yet.'
                  : 'No login entries available.'}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Profile" size="sm">
        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Full Name</label>
            <Input
              value={editForm.name}
              onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone Number</label>
            <Input
              value={editForm.phone}
              onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="Enter phone number"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}