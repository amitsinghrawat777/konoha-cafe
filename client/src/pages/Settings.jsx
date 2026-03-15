import { useState, useEffect } from 'react';
import {
  Save, AlertCircle, Pencil, Store, Clock, Globe, Phone,
  MapPin, FileText, Percent, Mail, KeyRound, Shield,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || '', avatar: user?.avatar || '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [cafe, setCafe] = useState(null);
  const [cafeForm, setCafeForm] = useState(null);
  const [editingCafe, setEditingCafe] = useState(false);
  const [savingCafe, setSavingCafe] = useState(false);
  const [loadingCafe, setLoadingCafe] = useState(true);

  const [mpinForm, setMpinForm] = useState({ newMpin: '', confirmMpin: '', password: '' });
  const [savingMpin, setSavingMpin] = useState(false);
  const [removingMpin, setRemovingMpin] = useState(false);

  useEffect(() => {
    api.get('/restaurant')
      .then(res => { setCafe(res.data.data); setCafeForm(res.data.data); })
      .catch(() => toast.error('Failed to load restaurant settings'))
      .finally(() => setLoadingCafe(false));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', { name: profile.name, avatar: profile.avatar });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating profile');
    } finally { setSavingProfile(false); }
  };

  const saveCafe = async (e) => {
    e.preventDefault();
    setSavingCafe(true);
    try {
      const res = await api.put('/restaurant', {
        name: cafeForm.name,
        tagline: cafeForm.tagline,
        address: cafeForm.address,
        phone: cafeForm.phone,
        email: cafeForm.email,
        website: cafeForm.website,
        gst: cafeForm.gst,
        taxRate: Number(cafeForm.taxRate),
        currency: cafeForm.currency,
        timezone: cafeForm.timezone,
        openTime: cafeForm.openTime,
        closeTime: cafeForm.closeTime,
        social: cafeForm.social,
      });
      setCafe(res.data.data);
      setCafeForm(res.data.data);
      setEditingCafe(false);
      toast.success('Restaurant settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSavingCafe(false); }
  };

  const cancelEdit = () => {
    setCafeForm(cafe);
    setEditingCafe(false);
  };

  const cf = (v, key) => setCafeForm(prev => ({ ...prev, [key]: v }));
  const cfs = (v, key) => setCafeForm(prev => ({ ...prev, social: { ...prev.social, [key]: v } }));

  const saveMpin = async (e) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(mpinForm.newMpin)) { toast.error('MPIN must be 4-6 digits'); return; }
    if (mpinForm.newMpin !== mpinForm.confirmMpin) { toast.error('MPINs do not match'); return; }
    if (!mpinForm.password) { toast.error('Password is required'); return; }
    setSavingMpin(true);
    try {
      await api.post('/auth/mpin/setup', { mpin: mpinForm.newMpin, password: mpinForm.password });
      updateUser({ hasMpin: true });
      setMpinForm({ newMpin: '', confirmMpin: '', password: '' });
      toast.success('MPIN set successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set MPIN');
    } finally { setSavingMpin(false); }
  };

  const removeMpin = async () => {
    const pwd = prompt('Enter your password to remove MPIN:');
    if (!pwd) return;
    setRemovingMpin(true);
    try {
      await api.delete('/auth/mpin', { data: { password: pwd } });
      updateUser({ hasMpin: false });
      toast.success('MPIN removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove MPIN');
    } finally { setRemovingMpin(false); }
  };

  const clearTodayOrders = async () => {
    if (!confirm('Clear all of today\'s orders? This cannot be undone.')) return;
    try {
      await api.delete('/orders/today');
      toast.success('Today\'s orders cleared');
    } catch { toast.error('Failed to clear orders'); }
  };

  const resetTables = async () => {
    if (!confirm('Reset all tables to free status? This cannot be undone.')) return;
    try {
      await api.put('/tables/reset-all', {});
      toast.success('All tables reset to free');
    } catch { toast.error('Failed to reset tables'); }
  };

  return (
    <div className="space-y-5 max-w-2xl animate-slide-up">
      <div>
        <h1 className="text-lg font-bold text-gray-900">Settings</h1>
        <p className="text-[11px] text-gray-400 mt-0.5">Manage your account and restaurant settings</p>
      </div>

      {/* ── Admin Profile ── */}
      <Card>
        <CardHeader>
          <CardTitle>Admin Profile</CardTitle>
          <CardDescription>Update your display name and avatar</CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="flex items-center gap-4 mb-2">
              <div className="w-14 h-14 bg-green-50 border border-green-200 rounded-full flex items-center justify-center text-2xl">
                {profile.avatar || '\u{1F464}'}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-400 capitalize">{user?.role} &middot; {user?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Display Name</label>
                <Input value={profile.name}
                  onChange={e => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Avatar Emoji</label>
                <Input placeholder="e.g. \u{1F35C}" value={profile.avatar}
                  onChange={e => setProfile({ ...profile, avatar: e.target.value })} />
              </div>
            </div>
            <Button type="submit" size="sm" disabled={savingProfile} className="gap-1.5">
              <Save size={12} /> {savingProfile ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* ── MPIN Security ── */}
      {user?.role === 'admin' && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield size={14} className="text-orange-500" />
              <div>
                <CardTitle>MPIN Security</CardTitle>
                <CardDescription>
                  {user.hasMpin
                    ? 'Your MPIN is active. Counter users need this to access features.'
                    : 'Set up an MPIN to enable counter role security gate.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5">
            <form onSubmit={saveMpin} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                    {user.hasMpin ? 'New MPIN' : 'MPIN'} (4-6 digits)
                  </label>
                  <Input type="text" inputMode="numeric" maxLength={6}
                    value={mpinForm.newMpin}
                    onChange={e => setMpinForm({ ...mpinForm, newMpin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="e.g. 1234" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Confirm MPIN</label>
                  <Input type="text" inputMode="numeric" maxLength={6}
                    value={mpinForm.confirmMpin}
                    onChange={e => setMpinForm({ ...mpinForm, confirmMpin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="Re-enter" required />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Current Password</label>
                <Input type="password" value={mpinForm.password}
                  onChange={e => setMpinForm({ ...mpinForm, password: e.target.value })}
                  placeholder="Your login password" required />
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={savingMpin} className="gap-1.5">
                  <KeyRound size={12} /> {savingMpin ? 'Saving...' : user.hasMpin ? 'Change MPIN' : 'Set MPIN'}
                </Button>
                {user.hasMpin && (
                  <Button type="button" variant="outline" size="sm" onClick={removeMpin}
                    disabled={removingMpin}
                    className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600">
                    {removingMpin ? 'Removing...' : 'Remove MPIN'}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ── Cafe Information ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Restaurant Information</CardTitle>
              <CardDescription>Your restaurant details, tax, and hours</CardDescription>
            </div>
            {!editingCafe && !loadingCafe && cafe && (
              <Button variant="outline" size="sm" onClick={() => setEditingCafe(true)} className="gap-1.5 h-8 text-xs">
                <Pencil size={11} /> Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          {loadingCafe ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !cafe ? (
            <p className="text-sm text-gray-400 py-4">Failed to load restaurant config.</p>
          ) : editingCafe ? (
            <form onSubmit={saveCafe} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Restaurant Name</label>
                  <Input value={cafeForm.name} onChange={e => cf(e.target.value, 'name')} required />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Tagline</label>
                  <Input value={cafeForm.tagline || ''} onChange={e => cf(e.target.value, 'tagline')} placeholder="Short description" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Address</label>
                <Input value={cafeForm.address || ''} onChange={e => cf(e.target.value, 'address')} placeholder="Full address" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone</label>
                  <Input value={cafeForm.phone || ''} onChange={e => cf(e.target.value, 'phone')} placeholder="+91 12345 67890" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Email</label>
                  <Input type="email" value={cafeForm.email || ''} onChange={e => cf(e.target.value, 'email')} placeholder="hello@cafe.com" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Website</label>
                  <Input value={cafeForm.website || ''} onChange={e => cf(e.target.value, 'website')} placeholder="https://..." />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">GST Number</label>
                  <Input value={cafeForm.gst || ''} onChange={e => cf(e.target.value, 'gst')} placeholder="22AAAAA0000A1Z5" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Tax Rate (%)</label>
                  <Input type="number" min={0} max={100} step={0.5} value={cafeForm.taxRate} onChange={e => cf(e.target.value, 'taxRate')} />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Opening Time</label>
                  <Input type="time" value={cafeForm.openTime || ''} onChange={e => cf(e.target.value, 'openTime')} />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Closing Time</label>
                  <Input type="time" value={cafeForm.closeTime || ''} onChange={e => cf(e.target.value, 'closeTime')} />
                </div>
              </div>

              <Separator />
              <p className="text-xs font-medium text-gray-500">Social Links</p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Instagram</label>
                  <Input value={cafeForm.social?.instagram || ''} onChange={e => cfs(e.target.value, 'instagram')} placeholder="@handle" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Facebook</label>
                  <Input value={cafeForm.social?.facebook || ''} onChange={e => cfs(e.target.value, 'facebook')} placeholder="Page URL" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">WhatsApp</label>
                  <Input value={cafeForm.social?.whatsapp || ''} onChange={e => cfs(e.target.value, 'whatsapp')} placeholder="+91..." />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <Button type="button" variant="outline" onClick={cancelEdit}>Cancel</Button>
                <Button type="submit" disabled={savingCafe} className="gap-1.5">
                  <Save size={12} /> {savingCafe ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          ) : (
            /* Read-only view */
            <div className="space-y-0">
              {[
                { icon: Store, label: 'Name', value: cafe.name },
                { icon: FileText, label: 'Tagline', value: cafe.tagline },
                { icon: MapPin, label: 'Address', value: cafe.address },
                { icon: Phone, label: 'Phone', value: cafe.phone },
                { icon: Mail, label: 'Email', value: cafe.email },
                { icon: Globe, label: 'Website', value: cafe.website },
                { icon: FileText, label: 'GST Number', value: cafe.gst },
                { icon: Percent, label: 'Tax Rate', value: cafe.taxRate ? `${cafe.taxRate}%` : '' },
                { icon: Clock, label: 'Hours', value: cafe.openTime && cafe.closeTime ? `${cafe.openTime} \u2013 ${cafe.closeTime}` : '' },
              ].filter(r => r.value).map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 py-2.5 border-b border-[#e5e7e0] last:border-0">
                  <Icon size={13} className="text-gray-400 shrink-0" />
                  <span className="text-xs text-gray-400 w-24 shrink-0">{label}</span>
                  <span className="text-sm text-gray-800 font-medium">{value}</span>
                </div>
              ))}
              {(cafe.social?.instagram || cafe.social?.facebook || cafe.social?.whatsapp) && (
                <>
                  <Separator className="my-2" />
                  <div className="flex items-center gap-3 py-2.5">
                    <Globe size={13} className="text-gray-400 shrink-0" />
                    <span className="text-xs text-gray-400 w-24 shrink-0">Social</span>
                    <div className="flex gap-3 text-xs text-gray-600">
                      {cafe.social.instagram && <span>IG: {cafe.social.instagram}</span>}
                      {cafe.social.facebook && <span>FB: {cafe.social.facebook}</span>}
                      {cafe.social.whatsapp && <span>WA: {cafe.social.whatsapp}</span>}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Danger Zone ── */}
      <Card className="border-red-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="text-red-500" />
            <CardTitle className="text-red-600">Danger Zone</CardTitle>
          </div>
          <CardDescription>These actions are irreversible. Proceed with caution.</CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          <div className="flex gap-3">
            <Button variant="outline" size="sm" onClick={clearTodayOrders}
              className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600">
              Clear Today's Orders
            </Button>
            <Button variant="outline" size="sm" onClick={resetTables}
              className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600">
              Reset All Tables
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
