import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LogIn } from 'lucide-react';

export default function Login() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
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

          <form onSubmit={handleSubmit} className="space-y-5">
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
