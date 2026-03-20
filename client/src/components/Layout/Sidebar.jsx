import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Map, ShoppingCart, UtensilsCrossed,
  Users, Store, CalendarRange, Settings, ChevronDown, ChevronLeft, ChevronRight,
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
          { label: 'View Map', to: '/floor-map' },
          { label: 'Edit Layout', to: '/floor-map/edit' },
        ],
      },
      { label: 'Bookings', icon: BookOpen, to: '/bookings' },
      { label: 'Orders', icon: ShoppingCart, to: '/orders' },
      { label: 'Menu', icon: UtensilsCrossed, to: '/menu' },
    ],
  },
  {
    section: 'MANAGE',
    items: [
      { label: 'Clients', icon: Users, to: '/clients' },
      { label: 'Inventory', icon: Package, to: '/inventory' },
      { label: 'My Restaurant', icon: Store, to: '/my-restaurant' },
      { label: 'Employees', icon: UserCog, to: '/employees' },
      { label: 'Reservations', icon: CalendarRange, to: '/reservations' },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { label: 'Settings', icon: Settings, to: '/settings' },
    ],
  },
];

function NavItem({ item, role, isExpanded, setExpanded }) {
  const location = useLocation();
  const Icon = item.icon;

  // Filter children by role
  const visibleChildren = item.children?.filter(c => {
    if (c.to === '/floor-map/edit') return role === 'admin';
    return true;
  });
  const hasKids = !!visibleChildren?.length;
  const childActive = hasKids && visibleChildren.some(c =>
    location.pathname === c.to || location.pathname.startsWith(c.to + '/')
  );
  const [open, setOpen] = useState(childActive);

  if (hasKids) {
    const parentActive = location.pathname.startsWith(item.to);
    return (
      <div className="relative group/nav">
        <button
          onClick={() => {
            if (!isExpanded && setExpanded) setExpanded(true);
            setOpen(v => !isExpanded ? true : !v);
          }}
          className={cn(
            'w-full flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-all group overflow-hidden',
            isExpanded ? 'gap-2.5 justify-start' : 'justify-center',
            parentActive
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-transparent'
          )}
          title={!isExpanded ? item.label : undefined}
        >
          <Icon size={isExpanded ? 15 : 18} strokeWidth={parentActive ? 2.2 : 1.75}
            className={cn('transition-colors shrink-0', parentActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600')}
          />
          {isExpanded && <span className="flex-1 text-left truncate">{item.label}</span>}
          {isExpanded && (
            <ChevronDown size={12} className={cn(
              'text-gray-400 transition-transform duration-200 shrink-0',
              open && 'rotate-180'
            )} />
          )}
        </button>
        {isExpanded && open && (
          <div className="mt-0.5 ml-4 pl-3 border-l border-[#e5e7e0] space-y-px overflow-hidden">
            {visibleChildren.map(c => (
              <NavLink key={c.to} to={c.to} end
                title={c.label}
                className={({ isActive }) => cn(
                  'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all truncate',
                  isActive ? 'text-green-700 bg-green-50' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
                )}
              >
                <span className="w-1 h-1 rounded-full bg-current opacity-50 shrink-0" />
                <span className="truncate">{c.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink to={item.to} end={item.end} title={!isExpanded ? item.label : undefined}
      className={({ isActive }) => cn(
        'flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-all group overflow-hidden relative',
        isExpanded ? 'gap-2.5 justify-start' : 'justify-center',
        isActive
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-transparent'
      )}
    >
      {({ isActive }) => (
        <>
          <Icon size={isExpanded ? 15 : 18} strokeWidth={isActive ? 2.2 : 1.75}
            className={cn('transition-colors shrink-0', isActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600')}
          />
          {isExpanded && <span className="flex-1 truncate">{item.label}</span>}
          {isActive && (
            <span className={cn(
              "rounded-full bg-green-500/60 shrink-0",
              isExpanded ? "w-1.5 h-1.5" : "absolute right-2 top-2 w-1.5 h-1.5 shadow-[0_0_4px_rgba(34,197,94,0.8)]"
            )} />
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({ isExpanded, setExpanded }) {
  const { connected } = useSocket() || {};
  const { user, logout } = useAuth();
  const [isHovered, setIsHovered] = useState(false);
  
  const showExpanded = isExpanded || isHovered;

  return (
    <>
      <div className={cn(
        "shrink-0 transition-[width] duration-300 ease-in-out hidden md:block z-0 relative",
        isExpanded ? "w-56" : "w-[68px]"
      )} />
      <aside 
        onMouseEnter={() => !isExpanded && setIsHovered(true)}
        onMouseLeave={() => !isExpanded && setIsHovered(false)}
        className={cn(
          "fixed left-0 top-0 h-screen bg-white border-r border-[#e5e7e0] flex flex-col shrink-0 transition-[width] duration-300 ease-in-out z-50",
          showExpanded ? "w-56" : "w-[68px]",
          isHovered && !isExpanded ? "shadow-[4px_0_24px_rgba(0,0,0,0.06)]" : ""
        )}
      >
      {/* Brand */}
      <div className={cn("px-4 pt-5 pb-4 flex items-center overflow-hidden transition-all duration-300", showExpanded ? "justify-start" : "justify-center")}>
        <div className="flex items-center gap-2.5 w-full">
          <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(22,163,74,0.3)]">
            <Flame size={15} className="text-white" strokeWidth={2.5} />
          </div>
          {showExpanded && (
            <div className="min-w-0 animate-in fade-in duration-300">
              <p className="text-gray-900 font-bold text-sm leading-tight truncate">ServeOS</p>
              <p className="text-gray-400 text-[10px] leading-none mt-0.5 truncate">Konoha Cafe · Dehradun</p>
            </div>
          )}
        </div>
      </div>

      <Separator />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 space-y-5">
        {NAV.map(({ section, items }) => {
          const filtered = items.filter(item => canSeeNavItem(user?.role, item.label));
          if (!filtered.length) return null;
          return (
            <div key={section}>
              {showExpanded ? (
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.12em] px-3 mb-1.5 truncate transition-opacity duration-300">
                  {section}
                </p>
              ) : (
                <div className="h-px bg-gray-100 mx-2 mb-3 mt-1" />
              )}
              <div className="space-y-1">
                {filtered.map(item => <NavItem key={item.to} item={item} role={user?.role} isExpanded={showExpanded} setExpanded={setExpanded} />)}
              </div>
            </div>
          );
        })}
      </nav>

      <Separator />

      {/* Footer */}
      <div className="px-2.5 py-3 space-y-2 overflow-hidden flex-shrink-0">

        {/* Live status */}
        <div className={cn(
          'flex items-center px-3 py-1.5 rounded-lg text-xs font-medium min-w-0',
          showExpanded ? 'gap-2 justify-start' : 'justify-center',
          connected ? 'text-green-600' : 'text-gray-400'
        )} title={connected ? 'Live connection' : 'Reconnecting...'}>
          {connected ? (
            <>
              <Wifi size={showExpanded ? 11 : 14} className="shrink-0" />
              {showExpanded && (
                <>
                  <span className="truncate">Live</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse ml-auto shrink-0" />
                </>
              )}
            </>
          ) : (
            <>
              <WifiOff size={showExpanded ? 11 : 14} className={showExpanded ? "" : "animate-pulse shrink-0"} />
              {showExpanded && <span className="animate-pulse truncate">Reconnecting…</span>}
            </>
          )}
        </div>

        {/* User row */}
        <div className={cn(
          "flex items-center rounded-lg hover:bg-gray-50 transition-colors group relative",
          showExpanded ? "gap-2.5 px-3 py-2 cursor-pointer" : "justify-center py-2"
        )}>
          <div className="w-7 h-7 rounded-full bg-green-100 border border-green-200 flex items-center justify-center shrink-0">
            <UserRound size={showExpanded ? 13 : 15} className="text-green-600" />
          </div>
          {showExpanded && (
            <>
              <div className="flex-1 min-w-0 animate-in fade-in duration-300">
                <p className="text-xs font-semibold text-gray-900 leading-tight truncate">{user?.name}</p>
                <p className={cn(
                  'text-[10px] font-semibold capitalize leading-none mt-0.5 truncate',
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
                className="opacity-0 group-hover:opacity-100 w-6 h-6 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all shrink-0"
              >
                <LogOut size={11} />
              </Button>
            </>
          )}
          {!showExpanded && (
            <button onClick={logout} className="absolute inset-0 w-full h-full flex items-center justify-center opacity-0 hover:opacity-100 bg-white/80 rounded-lg text-red-500 transition-opacity" title="Sign out">
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </aside>
    </>
  );
}
