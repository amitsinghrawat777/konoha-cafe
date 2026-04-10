import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { auth } from '../utils/firebase';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import config from '../config/env';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fbCred = await signInWithEmailAndPassword(auth, email, password);
      // Wait for auth context to sync with the backend
      const token = await fbCred.user.getIdToken(true);
      // We manually perform the sync test here to handle the UI explicitly
      // Note: AuthContext also does this, but keeping it here guarantees we catch network/MongoDB failure in the UI!
      const res = await fetch(`${config.apiUrl}/auth/sync`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Database sync failed. Contact Admin.');
      
      toast.success('Welcome back!');
      navigate('/'); // explicit redirect to dashboard root
    } catch (err) {
      auth.signOut(); // Clean up if sync or Firebase fails
      toast.error(err.message || 'Invalid credentials or Network Error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const fbCred = await signInWithPopup(auth, provider);
      
      const token = await fbCred.user.getIdToken(true);
      const res = await fetch(`${config.apiUrl}/auth/sync`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Database sync failed. Contact Admin.');

      toast.success('Welcome back!');
      navigate('/'); // explicit redirect to dashboard root
    } catch (err) {
      auth.signOut(); // Clean up Firebase state so user can retry
      toast.error(err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ backgroundColor: '#0a0a0f' }}>
      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-64 -right-64 w-[600px] h-[600px] rounded-full blur-3xl"
             style={{ background: 'rgba(249,115,22,0.06)' }} />
        <div className="absolute -bottom-64 -left-64 w-[600px] h-[600px] rounded-full blur-3xl"
             style={{ background: 'rgba(59,130,246,0.06)' }} />
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in">

        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
               style={{ backgroundColor: '#f97316' }}>
            <span className="text-white text-2xl font-black">S</span>
          </div>
          <h1 className="text-white text-3xl font-black tracking-tight">ServeOS</h1>
          <p className="text-sm mt-2" style={{ color: '#475569' }}>
            Konoha Cafe Management · Dehradun
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border p-8"
             style={{ backgroundColor: '#111118', borderColor: '#1e1e2e' }}>
          <h2 className="text-white text-xl font-bold mb-6">Sign in to your account</h2>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center py-3 rounded-xl border font-medium text-sm transition-colors mb-6 disabled:opacity-50"
            style={{ backgroundColor: 'white', borderColor: '#e2e8f0', color: '#1e293b' }}
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign in with Google
          </button>

          <div className="flex items-center mb-6">
            <div className="grow border-t" style={{ borderColor: '#1e1e2e' }}></div>
            <span className="shrink-0 px-3 text-xs" style={{ color: '#475569' }}>OR</span>
            <div className="grow border-t" style={{ borderColor: '#1e1e2e' }}></div>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2"
                     style={{ color: '#475569' }}>
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@konohacafe.com"
                autoComplete="email"
                required
                className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600
                           border outline-none transition-colors"
                style={{ backgroundColor: '#1a1a2e', borderColor: '#1e1e2e' }}
                onFocus={e  => e.target.style.borderColor = '#f97316'}
                onBlur={e   => e.target.style.borderColor = '#1e1e2e'}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2"
                     style={{ color: '#475569' }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder-gray-600
                             border outline-none transition-colors"
                  style={{ backgroundColor: '#1a1a2e', borderColor: '#1e1e2e' }}
                  onFocus={e => e.target.style.borderColor = '#f97316'}
                  onBlur={e  => e.target.style.borderColor = '#1e1e2e'}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: '#475569' }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                         text-white font-semibold text-sm transition-all duration-150
                         disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#f97316' }}
              onMouseEnter={e => { if (!loading) e.target.style.backgroundColor = '#ea580c'; }}
              onMouseLeave={e => { if (!loading) e.target.style.backgroundColor = '#f97316'; }}
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogIn size={16} />
              )}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs mt-6" style={{ color: '#1e1e2e' }}>
          ServeOS © {new Date().getFullYear()} · Konoha Cafe
        </p>
      </div>
    </div>
  );
}
