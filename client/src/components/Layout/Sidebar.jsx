import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Map, ShoppingCart, UtensilsCrossed,
  Users, Store, CalendarRange, Settings, ChevronDown,
  Flame, UserCog, BookOpen, Package, ReceiptText, Plus, CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { canSeeNavItem } from '../../utils/permissions';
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
      { label: 'Bills',         icon: ReceiptText,   to: '/bills'         },
      { label: 'Subscription',  icon: CreditCard,    to: '/subscription-billing' },
      { label: 'Clients',       icon: Users,         to: '/clients'       },
      { label: 'Inventory',     icon: Package,       to: '/inventory'     },
      { label: 'My Restaurant', icon: Store,         to: '/my-restaurant' },
      { label: 'Employees',     icon: UserCog,       to: '/employees'     },
      { label: 'Reservations',  icon: CalendarRange, to: '/reservations'  },
    ],
  },
];

function NavItem({ item, role, isExpanded }) {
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
          title={!isExpanded ? item.label : undefined}
          className={cn(
            'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
            parentActive
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100',
            !isExpanded && 'justify-center px-0'
          )}
        >
          <Icon size={15} strokeWidth={parentActive ? 2.2 : 1.75}
            className={cn('transition-colors shrink-0', parentActive ? 'text-green-600' : 'text-gray-600 group-hover:text-gray-700')}
          />
          {isExpanded && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              <ChevronDown size={12} className={cn(
                'text-gray-400 transition-transform duration-200',
                open && 'rotate-180'
              )} />
            </>
          )}
        </button>
        {open && isExpanded && (
          <div className="mt-0.5 ml-4 pl-3 border-l border-[#e5e7e0] space-y-px">
            {visibleChildren.map(c => (
              <NavLink key={c.to} to={c.to} end
                className={({ isActive }) => cn(
                  'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all',
                  isActive ? 'text-green-700 bg-green-50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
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
      title={!isExpanded ? item.label : undefined}
      className={({ isActive }) => cn(
        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
        isActive
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100',
        !isExpanded && 'justify-center px-0'
      )}
    >
      {({ isActive }) => (
        <>
          <Icon size={15} strokeWidth={isActive ? 2.2 : 1.75}
            className={cn('transition-colors shrink-0', isActive ? 'text-green-600' : 'text-gray-600 group-hover:text-gray-700')}
          />
          {isExpanded && (
            <>
              <span className="flex-1">{item.label}</span>
              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-green-500/60" />}
            </>
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({ isExpanded }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canCreateOrder = user?.role !== 'chef';

  const handleNewOrderClick = () => {
    navigate('/orders', { state: { openNewOrder: true } });
  };

  return (
    <aside className={cn(
      "min-h-screen bg-white border-r border-[#e5e7e0] flex flex-col shrink-0 transition-all duration-200 overflow-hidden",
      isExpanded ? "w-56" : "w-14"
    )}>

      {/* Brand */}
      <div className="px-4 pt-2 pb-2.5 flex items-center gap-3">
        {isExpanded ? (
          <div className="min-w-0">
            <p className="text-green-700 font-black text-xl leading-tight tracking-tight">ServeOS</p>
            <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-[0.15em] mt-0.5">Konoha Cafe</p>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center shrink-0
                            shadow-[0_2px_8px_rgba(22,163,74,0.3)]">
              <span className="text-white font-black text-sm">S</span>
            </div>
          </div>
        )}
      </div>

      <Separator />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV.map(({ section, items }) => {
          const filtered = items.filter(item => canSeeNavItem(user?.role, item.label));
          if (!filtered.length) return null;
          return (
            <div key={section}>
              {isExpanded && (
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.12em] px-3 mb-1.5">
                  {section}
                </p>
              )}
              <div className="space-y-px">
                {filtered.map(item => <NavItem key={item.to} item={item} role={user?.role} isExpanded={isExpanded} />)}
              </div>
            </div>
          );
        })}
      </nav>

      <Separator />

      {/* Footer */}
      <div className="px-2.5 py-3 space-y-2">

        {canCreateOrder && (
          <button
            type="button"
            onClick={handleNewOrderClick}
            aria-label="Create a new order"
            title={!isExpanded ? 'New Order' : undefined}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold border border-green-700 bg-green-700 text-white shadow-sm transition-all hover:bg-green-800 hover:border-green-800 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2',
              !isExpanded && 'justify-center px-0'
            )}
          >
            <Plus size={15} className="shrink-0" />
            {isExpanded && <span className="flex-1 text-left">New Order</span>}
          </button>
        )}

        <NavLink
          to="/settings"
          title={!isExpanded ? 'Settings' : undefined}
          className={({ isActive }) => cn(
            'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
            isActive
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100',
            !isExpanded && 'justify-center px-0'
          )}
        >
          {({ isActive }) => (
            <>
              <Settings
                size={15}
                strokeWidth={isActive ? 2.2 : 1.75}
                className={cn('transition-colors shrink-0', isActive ? 'text-green-600' : 'text-gray-600 group-hover:text-gray-700')}
              />
              {isExpanded && (
                <>
                  <span className="flex-1 text-left">Settings</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-green-500/60" />}
                </>
              )}
            </>
          )}
        </NavLink>
      </div>
    </aside>
  );
}
