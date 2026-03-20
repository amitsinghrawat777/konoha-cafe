import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, ChevronRight, PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '../../context/AuthContext';

const PAGE_META = {
  '/':               { title: 'Dashboard',      crumb: [] },
  '/floor-map':      { title: 'Floor Map',       crumb: ['Floor Map', 'View'] },
  '/floor-map/edit': { title: 'Edit Layout',     crumb: ['Floor Map', 'Edit'] },
  '/orders':         { title: 'Orders',          crumb: ['Orders'] },
  '/menu':           { title: 'Menu',            crumb: ['Menu'] },
  '/clients':        { title: 'Clients',         crumb: ['Manage', 'Clients'] },
  '/my-restaurant':  { title: 'My Restaurant',   crumb: ['Manage', 'My Restaurant'] },
  '/reservations':   { title: 'Reservations',    crumb: ['Manage', 'Reservations'] },
  '/settings':       { title: 'Settings',        crumb: ['System', 'Settings'] },
  '/restaurant-map': { title: 'Restaurant Map',  crumb: ['Floor Map'] },
  '/bookings':       { title: 'Bookings',        crumb: ['Bookings'] },
  '/employees':      { title: 'Employees',       crumb: ['Manage', 'Employees'] },
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Header({ toggleSidebar, isSidebarExpanded }) {
  const { user } = useAuth();
  const location  = useLocation();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const meta    = PAGE_META[location.pathname] ?? { title: 'ServeOS', crumb: [] };
  const timeStr = time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const dateStr = time.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  const isDash  = location.pathname === '/';

  return (
    <header className="h-[56px] bg-white border-b border-[#e5e7e0] flex items-center px-5 gap-3 shrink-0">

      {/* Sidebar Toggle & Left content */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar}
          className="h-8 w-8 text-gray-500 hover:bg-gray-100 hover:text-gray-900 shrink-0 border border-transparent"
          title={isSidebarExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
        >
          <PanelLeft size={16} />
        </Button>
        <div className="flex-1 min-w-0 pr-2">
          {isDash ? (
            <p className="text-sm font-semibold text-gray-900 truncate">
              {greeting()},{' '}
              <span className="text-green-600">{user?.name?.split(' ')[0]}</span>
              {' '}🍜
            </p>
          ) : (
            <div className="flex items-center gap-1.5 text-xs truncate">
              <span className="text-gray-400 font-medium shrink-0">ServeOS</span>
              {meta.crumb.map((c, i) => (
                <span key={i} className="flex items-center gap-1.5 shrink-0">
                  <ChevronRight size={10} className="text-gray-300" />
                  <span className={cn(
                    i === meta.crumb.length - 1 ? 'text-gray-900 font-semibold truncate' : 'text-gray-400 shrink-0'
                  )}>
                    {c}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live clock */}
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5
                      bg-gray-50 border border-[#e5e7e0] rounded-lg">
        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
        <span className="text-xs font-mono text-gray-500">{dateStr}</span>
        <span className="text-gray-300 text-xs">·</span>
        <span className="text-xs font-mono text-gray-500">{timeStr}</span>
      </div>

      {/* Notifications */}
      <Button variant="ghost" size="icon"
        className="relative h-8 w-8 text-gray-400 hover:text-gray-700 hover:bg-gray-100">
        <Bell size={15} />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-green-500 rounded-full
                         shadow-[0_0_5px_rgba(22,163,74,0.6)]" />
      </Button>
    </header>
  );
}
