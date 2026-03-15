import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Bell, Search, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/* Map paths → { title, breadcrumb } */
const PAGE_META = {
  '/':                { title: 'Dashboard',      crumb: [] },
  '/floor-map':       { title: 'Floor Map',       crumb: ['Floor Map', 'View'] },
  '/floor-map/edit':  { title: 'Edit Layout',     crumb: ['Floor Map', 'Edit'] },
  '/orders':          { title: 'Orders',          crumb: ['Orders'] },
  '/menu':            { title: 'Menu',            crumb: ['Menu'] },
  '/clients':         { title: 'Clients',         crumb: ['Manage', 'Clients'] },
  '/my-restaurant':   { title: 'My Restaurant',   crumb: ['Manage', 'My Restaurant'] },
  '/reservations':    { title: 'Reservations',    crumb: ['Manage', 'Reservations'] },
  '/settings':        { title: 'Settings',        crumb: ['System', 'Settings'] },
  /* legacy */
  '/restaurant-map':  { title: 'Restaurant Map',  crumb: ['Floor Map'] },
  '/bookings':        { title: 'Bookings',        crumb: ['Bookings'] },
  '/employees':       { title: 'Employees',       crumb: ['Manage', 'Employees'] },
};

const GREETINGS = ['Good morning', 'Good afternoon', 'Good evening'];
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return GREETINGS[0];
  if (h < 18) return GREETINGS[1];
  return GREETINGS[2];
}

export default function Header() {
  const { user } = useAuth();
  const location  = useLocation();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const meta     = PAGE_META[location.pathname] ?? { title: 'ServeOS', crumb: [] };
  const timeStr  = time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const dateStr  = time.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  const isDash   = location.pathname === '/';

  return (
    <header className="h-[56px] bg-sidebar border-b border-border flex items-center px-5 gap-3 shrink-0">

      {/* Left: title or greeting */}
      <div className="flex-1 min-w-0">
        {isDash ? (
          <p className="text-sm font-semibold text-hi truncate">
            {greeting()}, <span className="text-accent">{user?.name?.split(' ')[0]}</span> 🍜
          </p>
        ) : (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-lo font-medium">ServeOS</span>
            {meta.crumb.map((c, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <ChevronRight size={10} className="text-lo/40" />
                <span className={i === meta.crumb.length - 1 ? 'text-hi font-semibold' : 'text-lo'}>{c}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Live clock */}
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border rounded-lg">
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
        <span className="text-xs font-mono text-mid">{dateStr}</span>
        <span className="text-lo text-xs">·</span>
        <span className="text-xs font-mono text-mid">{timeStr}</span>
      </div>

      {/* Notifications */}
      <button className="relative btn-icon text-lo hover:text-mid">
        <Bell size={15} />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-accent rounded-full
                         shadow-[0_0_6px_rgba(22,163,74,0.7)]" />
      </button>

    </header>
  );
}
