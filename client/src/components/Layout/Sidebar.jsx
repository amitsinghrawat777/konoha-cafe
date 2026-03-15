import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Map, PenLine, ShoppingCart, UtensilsCrossed,
  Users, Store, CalendarRange, Settings, ChevronDown,
  Wifi, WifiOff, LogOut, UserRound,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

/* ─── Navigation tree ─────────────────────────────────── */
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
      { label: 'Orders', icon: ShoppingCart,    to: '/orders' },
      { label: 'Menu',   icon: UtensilsCrossed, to: '/menu'   },
    ],
  },
  {
    section: 'MANAGE',
    items: [
      { label: 'Clients',       icon: Users,         to: '/clients'       },
      { label: 'My Restaurant', icon: Store,         to: '/my-restaurant' },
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

/* ─── Single nav item ─────────────────────────────────── */
function NavItem({ item }) {
  const location   = useLocation();
  const Icon       = item.icon;
  const hasKids    = !!item.children?.length;
  const childActive = hasKids && item.children.some(c =>
    location.pathname === c.to || location.pathname.startsWith(c.to + '/')
  );
  const [open, setOpen] = useState(childActive);

  if (hasKids) {
    const parentActive = location.pathname.startsWith(item.to);
    return (
      <div>
        <button
          onClick={() => setOpen(v => !v)}
          className={[
            'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-all group',
            parentActive
              ? 'bg-accent/10 text-accent border border-accent/20'
              : 'text-mid hover:text-hi hover:bg-surface',
          ].join(' ')}
        >
          <Icon size={15} strokeWidth={parentActive ? 2.2 : 1.75}
            className={parentActive ? 'text-accent' : 'text-lo group-hover:text-mid'} />
          <span className="flex-1 text-left">{item.label}</span>
          <ChevronDown size={12} className={`text-lo transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="mt-0.5 ml-4 pl-3 border-l border-border space-y-px">
            {item.children.map(c => (
              <NavLink
                key={c.to} to={c.to} end
                className={({ isActive }) => [
                  'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all',
                  isActive ? 'text-accent bg-accent/8' : 'text-lo hover:text-mid hover:bg-surface/60',
                ].join(' ')}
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
    <NavLink
      to={item.to} end={item.end}
      className={({ isActive }) => [
        'flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-all group',
        isActive
          ? 'bg-accent/10 text-accent border border-accent/20'
          : 'text-mid hover:text-hi hover:bg-surface',
      ].join(' ')}
    >
      {({ isActive }) => (
        <>
          <Icon size={15} strokeWidth={isActive ? 2.2 : 1.75}
            className={isActive ? 'text-accent' : 'text-lo group-hover:text-mid transition-colors'} />
          <span className="flex-1">{item.label}</span>
          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-accent/50" />}
        </>
      )}
    </NavLink>
  );
}

/* ─── Sidebar ─────────────────────────────────────────── */
export default function Sidebar() {
  const { connected } = useSocket() || {};
  const { user, logout } = useAuth();

  return (
    <aside className="w-56 min-h-screen bg-sidebar border-r border-border flex flex-col shrink-0">

      {/* Brand */}
      <div className="px-4 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0
                          shadow-[0_0_14px_rgba(22,163,74,0.3)]">
            <span className="text-white font-black text-sm leading-none tracking-tight">S</span>
          </div>
          <div className="min-w-0">
            <p className="text-hi font-bold text-sm leading-tight">ServeOS</p>
            <p className="text-lo text-2xs leading-none mt-0.5 truncate">Konoha Cafe · Dehradun</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV.map(({ section, items }) => (
          <div key={section}>
            <p className="section-label">{section}</p>
            <div className="space-y-px">
              {items.map(item => <NavItem key={item.to} item={item} />)}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-border px-2.5 py-3 space-y-1">

        {/* Live status */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
          ${connected ? 'text-free' : 'text-lo'}`}>
          {connected
            ? <><Wifi size={11} /><span>Live</span><span className="w-1.5 h-1.5 rounded-full bg-free animate-pulse ml-auto" /></>
            : <><WifiOff size={11} /><span className="animate-pulse">Reconnecting…</span></>}
        </div>

        {/* User row */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-surface transition-colors cursor-pointer group">
          <div className="w-7 h-7 rounded-full bg-accent/15 border border-accent/25
                          flex items-center justify-center shrink-0">
            <UserRound size={14} className="text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-hi leading-tight truncate">{user?.name}</p>
            <p className="text-2xs text-lo capitalize">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-red-500/15
                       text-lo hover:text-red-400 transition-all"
          >
            <LogOut size={11} />
          </button>
        </div>
      </div>
    </aside>
  );
}
