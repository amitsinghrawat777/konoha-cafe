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
            'w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-all group',
            parentActive
              ? 'bg-[#9df197] text-[#005c15] shadow-sm'
              : 'text-[#4d626c] hover:text-[#2d3432] hover:bg-white/60',
            !isExpanded && 'justify-center px-0'
          )}
        >
          <Icon size={15} strokeWidth={parentActive ? 2.2 : 1.75}
            className={cn('transition-colors shrink-0', parentActive ? 'text-[#005c15]' : 'text-[#4d626c] group-hover:text-[#2d3432]')}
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
          <div className="mt-1 ml-4 pl-4 border-l-2 border-[#dde4e1] space-y-1">
            {visibleChildren.map(c => (
              <NavLink key={c.to} to={c.to} end
                className={({ isActive }) => cn(
                  'flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold transition-all',
                  isActive ? 'text-[#1c6d25] bg-[#eaefec]' : 'text-[#4d626c] hover:text-[#2d3432] hover:bg-white/40'
                )}
              >
                {({ isActive }) => (
                  <>
                    <span className={cn("w-1.5 h-1.5 rounded-full bg-current", isActive ? "opacity-100" : "opacity-40")} />
                    {c.label}
                  </>
                )}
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
        'flex items-center gap-2.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-all group',
        isActive
          ? 'bg-[#9df197] text-[#005c15] shadow-sm'
          : 'text-[#4d626c] hover:text-[#2d3432] hover:bg-white/60',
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
      "min-h-screen bg-[#f1f4f2] text-[#2d3432] flex flex-col shrink-0 transition-all duration-300 overflow-hidden shadow-[2px_0_12px_rgba(45,52,50,0.02)]",
      isExpanded ? "w-[224px]" : "w-16"
    )}>

      {/* Brand */}
      <div className="px-4 pt-2 pb-2.5 flex items-center gap-3">
        {isExpanded ? (
          <div className="min-w-0 pr-2">
            <p className="text-[#1c6d25] font-manrope font-bold text-xl leading-tight tracking-tight">ServeOS</p>
            <p className="text-[#59615f] text-[10px] font-bold uppercase tracking-[0.1em] mt-0.5">Konoha Cafe</p>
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

      <div className="h-px bg-gradient-to-r from-transparent via-[#dde4e1] to-transparent w-4/5 mx-auto opacity-70" />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-8 glass-scrollbar">
        {NAV.map(({ section, items }) => {
          const filtered = items.filter(item => canSeeNavItem(user?.role, item.label));
          if (!filtered.length) return null;
          return (
            <div key={section} className="space-y-1.5">
              {isExpanded && (
                <p className="text-[10px] font-bold text-[#59615f] uppercase tracking-widest px-4 mb-3 opacity-80">
                  {section}
                </p>
              )}
              <div className="space-y-1">
                {filtered.map(item => <NavItem key={item.to} item={item} role={user?.role} isExpanded={isExpanded} />)}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="px-4 py-6 space-y-3 bg-gradient-to-t from-[#eaefec] to-transparent">

        {canCreateOrder && (
          <button
            type="button"
            onClick={handleNewOrderClick}
            aria-label="Create a new order"
            title={!isExpanded ? 'New Order' : undefined}
            className={cn(
              'w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-full text-sm font-bold bg-gradient-to-br from-[#1c6d25] to-[#096119] text-white shadow-[0_8px_16px_rgba(28,109,37,0.2)] transition-all hover:scale-[1.02] active:scale-95 hover:shadow-[0_12px_20px_rgba(28,109,37,0.3)]',
              !isExpanded && 'px-0 h-12 w-12 mx-auto rounded-full'
            )}
          >
            <Plus size={18} className="shrink-0" />
            {isExpanded && <span className="flex-1 text-left">New Order</span>}
          </button>
        )}

        <NavLink
          to="/settings"
          title={!isExpanded ? 'Settings' : undefined}
          className={({ isActive }) => cn(
            'flex items-center gap-2.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-all group',
            isActive
              ? 'bg-[#9df197] text-[#005c15] shadow-sm'
              : 'text-[#4d626c] hover:text-[#2d3432] hover:bg-white/60',
            !isExpanded && 'justify-center px-0 bg-[#eaefec]'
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
