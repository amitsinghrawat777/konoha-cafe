import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, PanelLeft, Search, Package, UtensilsCrossed, X, Armchair, CreditCard, LogOut, Settings, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import config from '../../config/env';

const PAGE_META = {
  '/':               { title: 'Dashboard',      crumb: [] },
  '/floor-map':      { title: 'Floor Map',       crumb: [{ label: 'Floor Map', path: '/floor-map' }, { label: 'View' }] },
  '/floor-map/edit': { title: 'Edit Layout',     crumb: [{ label: 'Floor Map', path: '/floor-map' }, { label: 'Edit' }] },
  '/orders':         { title: 'Orders',          crumb: [{ label: 'Orders' }] },
  '/menu':           { title: 'Menu',            crumb: [{ label: 'Menu' }] },
  '/clients':        { title: 'Clients',         crumb: [{ label: 'Manage' }, { label: 'Clients' }] },
  '/profile':        { title: 'User Profile',    crumb: [{ label: 'Accounts and Configurations' }, { label: 'User Profile' }] },
  '/subscription-billing': { title: 'Subscription & Billing', crumb: [{ label: 'Accounts and Configurations' }, { label: 'Subscription & Billing' }] },
  '/my-restaurant':  { title: 'My Restaurant',   crumb: [{ label: 'Manage' }, { label: 'My Restaurant' }] },
  '/reservations':   { title: 'Reservations',    crumb: [{ label: 'Manage' }, { label: 'Reservations' }] },
  '/settings':       { title: 'Settings',        crumb: [{ label: 'System' }, { label: 'Settings' }] },
  '/restaurant-map': { title: 'Restaurant Map',  crumb: [{ label: 'Floor Map' }] },
  '/bookings':       { title: 'Bookings',        crumb: [{ label: 'Bookings' }] },
  '/employees':      { title: 'Employees',       crumb: [{ label: 'Manage' }, { label: 'Employees' }] },
  '/inventory':      { title: 'Inventory',       crumb: [{ label: 'Manage' }, { label: 'Inventory' }] },
};

// Map crumb labels to their routes for clickable breadcrumbs
const CRUMB_ROUTES = {
  'Dashboard': '/',
  'Floor Map': '/floor-map',
  'Bookings': '/bookings',
  'Orders': '/orders',
  'Menu': '/menu',
  'Clients': '/clients',
  'User Profile': '/profile',
  'Subscription & Billing': '/subscription-billing',
  'Inventory': '/inventory',
  'My Restaurant': '/my-restaurant',
  'Employees': '/employees',
  'Reservations': '/reservations',
  'Settings': '/settings',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const API_BASE = config.apiUrl.replace(/\/api$/, '');

// Status color map for table results
const TABLE_STATUS_COLORS = {
  free:     'text-green-600 bg-green-50',
  occupied: 'text-orange-600 bg-orange-50',
  booked:   'text-blue-600 bg-blue-50',
  reserved: 'text-purple-600 bg-purple-50',
};

export default function Header({ toggleSidebar, isSidebarExpanded }) {
  const { user, logout } = useAuth();
  const location  = useLocation();
  const navigate  = useNavigate();
  const [time, setTime] = useState(new Date());
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // Omnibar state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debouncedQuery = useDebounce(query, 300);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Fetch search results when debounced query changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    fetch(`${API_BASE}/api/search?q=${encodeURIComponent(debouncedQuery)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        setResults(data);
        setIsOpen(true);
        setActiveIndex(-1);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('Search error:', err);
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [debouncedQuery]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on route change
  useEffect(() => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    setIsProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleProfileOutside(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setIsProfileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleProfileOutside);
    return () => document.removeEventListener('mousedown', handleProfileOutside);
  }, []);

  // Keyboard shortcut: Ctrl+K to focus search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleSelect(item) {
    setQuery('');
    setResults([]);
    setIsOpen(false);

    switch (item.type) {
      case 'inventory':
        // Navigate to inventory page with highlight param to auto-open item profile
        navigate(`/inventory?highlight=${item.id}`);
        break;
      case 'menu':
        // Navigate to menu page with highlight param to auto-open item
        navigate(`/menu?highlight=${item.id}`);
        break;
      case 'table':
        // Navigate to floor-map with table param to auto-select and open order
        navigate(`/floor-map?table=${item.id}`);
        break;
      default:
        navigate('/');
    }
  }

  function handleKeyDown(e) {
    if (!isOpen || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  }

  function clearSearch() {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  }

  function getItemIcon(type) {
    switch (type) {
      case 'inventory': return <Package size={14} />;
      case 'menu':      return <UtensilsCrossed size={14} />;
      case 'table':     return <Armchair size={14} />;
      default:          return <Search size={14} />;
    }
  }

  function getItemColors(item) {
    switch (item.type) {
      case 'inventory': return { icon: 'bg-blue-50 text-blue-500', badge: 'bg-blue-50 text-blue-600' };
      case 'menu':      return { icon: 'bg-orange-50 text-orange-500', badge: 'bg-orange-50 text-orange-600' };
      case 'table': {
        const status = item.extra?.status || 'free';
        const statusClass = TABLE_STATUS_COLORS[status] || TABLE_STATUS_COLORS.free;
        return { icon: statusClass, badge: statusClass };
      }
      default: return { icon: 'bg-gray-50 text-gray-500', badge: 'bg-gray-50 text-gray-600' };
    }
  }

  function getTypeLabel(item) {
    if (item.type === 'table') {
      const status = item.extra?.status || 'free';
      return status.charAt(0).toUpperCase() + status.slice(1);
    }
    return item.type === 'inventory' ? 'Inventory' : 'Menu';
  }

  const meta    = PAGE_META[location.pathname] ?? { title: 'ServeOS', crumb: [] };
  const timeStr = time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const dateStr = time.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  const isDash  = location.pathname === '/';

  const normalizedPlan = String(user?.subscriptionPlan || user?.plan || 'free').toLowerCase();
  const planMeta = normalizedPlan === 'premium'
    ? { label: 'Premium', className: 'bg-violet-600 hover:bg-violet-500' }
    : normalizedPlan === 'trial'
      ? { label: 'Trial', className: 'bg-amber-700 hover:bg-amber-600' }
      : { label: 'Free', className: 'bg-gray-600 hover:bg-gray-500' };

  const displayName = user?.name || '—';
  const username = user?.username || user?.email?.split('@')[0] || '—';
  const email = user?.email || '—';
  const initials = (displayName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <header className="h-[56px] bg-[#f8faf8] flex items-center px-5 gap-4 shrink-0 transition-all">

      {/* Sidebar Toggle & Left content */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar}
          aria-label={isSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className="h-8 w-8 text-gray-500 hover:bg-gray-100 hover:text-gray-900 shrink-0 border border-transparent"
          title={isSidebarExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
        >
          <PanelLeft size={16} />
        </Button>
        <div className="flex-1 min-w-0 pr-2">
          {isDash ? (
            <p className="text-sm font-semibold text-gray-900 truncate">
              {greeting()},{' '}
              <span className="text-[#1c6d25]">{user?.name?.split(' ')[0]}</span>
              {' '}🍜
            </p>
          ) : (
            <div className="flex items-center gap-1.5 text-xs truncate">
              <span
                className="text-gray-500 font-medium shrink-0 hover:text-green-600 cursor-pointer transition-colors"
                onClick={() => navigate('/')}
              >
                ServeOS
              </span>
              {meta.crumb.map((c, i) => {
                const isLast = i === meta.crumb.length - 1;
                const route = c.path || CRUMB_ROUTES[c.label];
                const isClickable = !isLast && route;
                return (
                  <span key={i} className="flex items-center gap-1.5 shrink-0">
                    <ChevronRight size={10} className="text-gray-300" />
                    <span
                      className={cn(
                        isLast
                          ? 'text-gray-900 font-semibold truncate'
                          : isClickable
                            ? 'text-gray-500 shrink-0 hover:text-green-600 cursor-pointer transition-colors'
                            : 'text-gray-500 shrink-0'
                      )}
                      onClick={isClickable ? () => navigate(route) : undefined}
                    >
                      {c.label}
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Omnibar Search */}
      <div ref={wrapperRef} className="relative hidden md:block">
        <div className={cn(
          "flex items-center gap-2 px-4 py-1.5 rounded-full border transition-all duration-300",
          "bg-[#f1f4f2] text-[#2d3432]",
          isOpen
            ? "border-[#1c6d25]/20 ring-4 ring-[#1c6d25]/5 bg-white shadow-[0_4px_12px_rgba(28,109,37,0.05)]"
            : "border-transparent hover:border-[#dde4e1]"
        )}>
          <Search size={14} className={cn(
            "shrink-0 transition-colors",
            isOpen ? "text-[#1c6d25]" : "text-[#59615f]"
          )} />
          <input
            ref={inputRef}
            id="omnibar-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search menu, inventory, tables…"
            className="bg-transparent border-none outline-none text-xs text-gray-700 placeholder:text-gray-400 w-[180px] lg:w-[240px]"
          />
          {query ? (
            <button onClick={clearSearch} className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={13} />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-[10px] font-mono text-gray-600 shrink-0">
              Ctrl K
            </kbd>
          )}
          {isLoading && (
            <span className="w-3 h-3 border-2 border-green-400 border-t-transparent rounded-full animate-spin shrink-0" />
          )}
        </div>

        {/* Search Results Dropdown */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-50 min-w-[320px]"
               style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {results.length === 0 && !isLoading ? (
              <div className="px-4 py-6 text-center">
                <Search size={20} className="mx-auto mb-2 text-gray-300" />
                <p className="text-xs text-gray-400">No results for "<span className="font-medium text-gray-500">{debouncedQuery}</span>"</p>
              </div>
            ) : (
              <div className="py-1">
                {results.map((item, idx) => {
                  const colors = getItemColors(item);
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors",
                        activeIndex === idx ? "bg-green-50" : "hover:bg-gray-50"
                      )}
                    >
                      <span className={cn(
                        "flex items-center justify-center w-7 h-7 rounded-md shrink-0",
                        colors.icon
                      )}>
                        {getItemIcon(item.type)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{item.name}</p>
                        <p className="text-[10px] text-gray-400 truncate">{item.detail}</p>
                      </div>
                      <span className={cn(
                        "text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0",
                        colors.badge
                      )}>
                        {getTypeLabel(item)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live clock */}
      <div className="hidden md:flex items-center gap-1.5 px-4 py-1.5
                      bg-[#f1f4f2] rounded-full">
        <span className="text-xs font-inter text-[#59615f] font-medium">{dateStr}</span>
        <span className="text-[#acb3b1] text-xs font-bold">·</span>
        <span className="text-xs font-inter text-[#4d626c] font-bold">{timeStr}</span>
      </div>

      {/* Notifications */}
      <button
        type="button"
        onClick={() => navigate('/subscription-billing')}
        className={cn(
          'inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold text-white transition-colors',
          planMeta.className
        )}
      >
        <CreditCard size={13} className="shrink-0" />
        <span>{planMeta.label}</span>
      </button>

      {/* Notifications */}
      <Button variant="ghost" size="icon"
        aria-label="Open notifications"
        className="relative h-10 w-10 rounded-full text-[#4d626c] hover:text-[#2d3432] hover:bg-[#f1f4f2]">
        <Bell size={16} />
        <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-[#1c6d25] rounded-full
                         shadow-[0_0_5px_rgba(28,109,37,0.6)] animate-pulse" />
      </Button>

      <div ref={profileMenuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setIsProfileMenuOpen((prev) => !prev)}
          className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 text-white text-xs font-bold flex items-center justify-center border border-cyan-300/40 shadow-[0_2px_8px_rgba(14,165,233,0.35)]"
          aria-label="Open profile menu"
        >
          {initials || 'U'}
        </button>

        {isProfileMenuOpen && (
          <div className="absolute right-0 top-[calc(100%+10px)] w-[280px] bg-[#0f1217] border border-gray-800 rounded-xl shadow-2xl overflow-hidden z-[230] animate-slide-in">
            <div className="p-4 border-b border-gray-800">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 text-white text-sm font-bold flex items-center justify-center shrink-0">
                  {initials || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-100 truncate">{displayName}</p>
                  <p className="text-xs text-gray-400 truncate">{username}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <p className="text-xs text-gray-400 truncate">{email}</p>
                    {user?.emailVerified && <CheckCircle2 size={13} className="text-green-500 shrink-0" />}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2 border-b border-gray-800">
              <button
                type="button"
                onClick={() => {
                  navigate('/profile');
                  setIsProfileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-gray-200 hover:bg-white/5 rounded-lg transition-colors"
              >
                <Settings size={14} className="text-gray-400" />
                <span>My Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('/subscription-billing');
                  setIsProfileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-gray-200 hover:bg-white/5 rounded-lg transition-colors"
              >
                <CreditCard size={14} className="text-gray-400" />
                <span>Subscription and Billing</span>
              </button>
            </div>

            <div className="p-2">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
