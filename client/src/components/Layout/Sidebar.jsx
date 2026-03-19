import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Map, ShoppingCart, UtensilsCrossed,
  Users, Store, CalendarRange, Settings, ChevronDown,
  Wifi, WifiOff, LogOut, UserRound, Flame, UserCog, BookOpen, Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { canSeeNavItem } from '../../utils/permissions';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  {
    section: 'MAIN',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, to: '/', end: true },
      {
        label: 'Floor Map', icon: Map, to: '/floor-map',
        children: [
          { label: 'View Map',    to: '/floor-map' },
          { label: 'Edit Layout', to: '/floor-map/edit' },
        ],
      },
      { label: 'Bookings', icon: BookOpen,        to: '/bookings'  },
      { label: 'Orders',   icon: ShoppingCart,    to: '/orders'    },
      { label: 'Menu',     icon: UtensilsCrossed, to: '/menu'      },
    ],
  },
  {
    section: 'MANAGE',
    items: [
      { label: 'Clients',       icon: Users,         to: '/clients'       },
      { label: 'Inventory',     icon: Package,       to: '/inventory'     },
      { label: 'My Restaurant', icon: Store,         to: '/my-restaurant' },
      { label: 'Employees',     icon: UserCog,       to: '/employees'     },
      { label: 'Reservations',  icon: CalendarRange, to: '/reservations'  },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { label: 'Settings', icon: Settings, to: '/settings' },
    ],
  },
];

function NavItem({ item, role }) {
  const location   = useLocation();
  const Icon       = item.icon;

  // Filter children by role
  const visibleChildren = item.children?.filter(c => {
    if (c.to === '/floor-map/edit') return role === 'admin';
    return true;
  });
  const hasKids    = !!visibleChildren?.length;
  const childActive = hasKids && visibleChildren.some(c =>
    location.pathname === c.to || location.pathname.startsWith(c.to + '/')
  );
  const [open, setOpen] = useState(childActive);

  if (hasKids) {
    const parentActive = location.pathname.startsWith(item.to);
    return (
      <div>
        <button
          onClick={() => setOpen(v => !v)}
          className={cn(
            'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
            parentActive
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
          )}
        >
          <Icon size={15} strokeWidth={parentActive ? 2.2 : 1.75}
            className={cn('transition-colors', parentActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600')}
          />
          <span className="flex-1 text-left">{item.label}</span>
          <ChevronDown size={12} className={cn(
            'text-gray-400 transition-transform duration-200',
            open && 'rotate-180'
          )} />
        </button>
        {open && (
          <div className="mt-0.5 ml-4 pl-3 border-l border-[#e5e7e0] space-y-px">
            {visibleChildren.map(c => (
              <NavLink key={c.to} to={c.to} end
                className={({ isActive }) => cn(
                  'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all',
                  isActive ? 'text-green-700 bg-green-50' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
                )}
              >
                <span className="w-1 h-1 rounded-full bg-current opacity-50" />
                {c.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink to={item.to} end={item.end}
      className={({ isActive }) => cn(
        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
        isActive
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
      )}
    >
      {({ isActive }) => (
        <>
          <Icon size={15} strokeWidth={isActive ? 2.2 : 1.75}
            className={cn('transition-colors', isActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600')}
          />
          <span className="flex-1">{item.label}</span>
          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-green-500/60" />}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { connected } = useSocket() || {};
  const { user, logout } = useAuth();

  return (
    <aside className="w-56 min-h-screen bg-white border-r border-[#e5e7e0] flex flex-col shrink-0">

      {/* Brand */}
      <div className="px-4 pt-5 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center shrink-0
                          shadow-[0_2px_8px_rgba(22,163,74,0.3)]">
            <Flame size={15} className="text-white" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="text-gray-900 font-bold text-sm leading-tight">ServeOS</p>
            <p className="text-gray-400 text-[10px] leading-none mt-0.5 truncate">Konoha Cafe · Dehradun</p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV.map(({ section, items }) => {
          const filtered = items.filter(item => canSeeNavItem(user?.role, item.label));
          if (!filtered.length) return null;
          return (
            <div key={section}>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.12em] px-3 mb-1.5">
                {section}
              </p>
              <div className="space-y-px">
                {filtered.map(item => <NavItem key={item.to} item={item} role={user?.role} />)}
              </div>
            </div>
          );
        })}
      </nav>

      <Separator />

      {/* Footer */}
      <div className="px-2.5 py-3 space-y-1">

        {/* Live status */}
        <div className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium',
          connected ? 'text-green-600' : 'text-gray-400'
        )}>
          {connected ? (
            <><Wifi size={11} /><span>Live</span>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse ml-auto" />
            </>
          ) : (
            <><WifiOff size={11} /><span className="animate-pulse">Reconnecting…</span></>
          )}
        </div>

        {/* User row */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg
                        hover:bg-gray-50 transition-colors cursor-pointer group">
          <div className="w-7 h-7 rounded-full bg-green-100 border border-green-200
                          flex items-center justify-center shrink-0">
            <UserRound size={13} className="text-green-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-900 leading-tight truncate">{user?.name}</p>
            <p className={cn(
              'text-[10px] font-semibold capitalize leading-none mt-0.5',
              user?.role === 'admin' ? 'text-green-600' :
              user?.role === 'counter' ? 'text-blue-600' :
              user?.role === 'chef' ? 'text-orange-600' : 'text-gray-400'
            )}>{user?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            title="Sign out"
            className="opacity-0 group-hover:opacity-100 w-6 h-6 text-gray-400
                       hover:text-red-500 hover:bg-red-50 transition-all"
          >
            <LogOut size={11} />
          </Button>
        </div>
      </div>
    </aside>
  );
}
