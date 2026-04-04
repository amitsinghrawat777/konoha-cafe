const ROUTE_ACCESS = {
  '/':               ['admin', 'counter', 'chef'],
  '/floor-map':      ['admin', 'counter', 'chef'],
  '/floor-map/edit': ['admin'],
  '/bookings':       ['admin', 'counter', 'chef'],
  '/orders':         ['admin', 'counter', 'chef'],
  '/menu':           ['admin', 'counter', 'chef'],
  '/clients':        ['admin', 'counter'],
  '/clients/:id':    ['admin', 'counter'],
  '/my-restaurant':  ['admin', 'counter'],
  '/profile':        ['admin', 'counter', 'chef'],
  '/subscription-billing': ['admin', 'counter', 'chef'],
  '/employees':      ['admin'],
  '/inventory':      ['admin', 'counter'],
  '/reservations':   ['admin', 'counter'],
  '/settings':       ['admin'],
  '/bills':          ['admin', 'counter'],
};

const NAV_ACCESS = {
  'Dashboard':     ['admin', 'counter', 'chef'],
  'Floor Map':     ['admin', 'counter', 'chef'],
  'Bookings':      ['admin', 'counter', 'chef'],
  'Orders':        ['admin', 'counter', 'chef'],
  'Menu':          ['admin', 'counter', 'chef'],
  'Clients':       ['admin', 'counter'],
  'My Restaurant': ['admin', 'counter'],
  'Subscription':  ['admin', 'counter', 'chef'],
  'Employees':     ['admin'],
  'Inventory':     ['admin', 'counter'],
  'Reservations':  ['admin', 'counter'],
  'Settings':      ['admin'],
  'Bills':         ['admin', 'counter'],
};

const MPIN_REQUIRED_ROLES = ['counter'];

export function canAccessRoute(role, path) {
  const normalized = path.replace(/\/clients\/[^/]+/, '/clients/:id');
  const allowed = ROUTE_ACCESS[normalized];
  if (!allowed) return false;
  return allowed.includes(role);
}

export function canSeeNavItem(role, label) {
  const allowed = NAV_ACCESS[label];
  if (!allowed) return true;
  return allowed.includes(role);
}

export function needsMpinGate(role) {
  return MPIN_REQUIRED_ROLES.includes(role);
}
