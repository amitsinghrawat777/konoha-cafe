import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/Layout/Layout';
import { canAccessRoute } from './utils/permissions';
import toast from 'react-hot-toast';

/* ─── Eagerly loaded ─────────────────────────────────── */
import Login     from './pages/Login';
import Dashboard from './pages/Dashboard';

/* ─── Lazily loaded pages ────────────────────────────── */
const FloorMap      = lazy(() => import('./pages/FloorMap'));
const FloorMapEdit  = lazy(() => import('./pages/FloorMapEdit'));
const Orders        = lazy(() => import('./pages/Orders'));
const Menu          = lazy(() => import('./pages/Menu'));
const Clients       = lazy(() => import('./pages/Clients'));
const Inventory     = lazy(() => import('./pages/Inventory'));
const ClientDetail  = lazy(() => import('./pages/ClientDetail'));
const MyRestaurant  = lazy(() => import('./pages/MyRestaurant'));
const Reservations  = lazy(() => import('./pages/Reservations'));
const Settings      = lazy(() => import('./pages/Settings'));
const Bills         = lazy(() => import('./pages/Bills'));
const Profile       = lazy(() => import('./pages/Profile'));
const SubscriptionBilling = lazy(() => import('./pages/SubscriptionBilling'));

/* legacy routes still referenced elsewhere */
const RestaurantMap = lazy(() => import('./pages/RestaurantMap'));
const Bookings      = lazy(() => import('./pages/Bookings'));
const Employees     = lazy(() => import('./pages/Employees'));

/* ─── Loaders ────────────────────────────────────────── */
const PageLoader = () => (
  <div className="flex-1 flex items-center justify-center">
    <div className="w-7 h-7 border-2 border-accent border-t-transparent rounded-full animate-spin" />
  </div>
);

const AppLoader = () => (
  <div className="min-h-screen bg-bg flex flex-col items-center justify-center gap-3">
    <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    <p className="text-lo text-sm">Loading ServeOS…</p>
  </div>
);

/* ─── Route guards ──────────────────────────────────── */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLoader />;
  return user ? children : <Navigate to="/login" replace />;
}

function RoleRoute({ path, children }) {
  const { user } = useAuth();
  const [redirect, setRedirect] = useState(false);

  useEffect(() => {
    if (user && !canAccessRoute(user.role, path)) {
      toast.error("Permission Denied", { id: 'permission-toast' });
      setRedirect(true);
    }
  }, [user, path]);

  if (redirect || (user && !canAccessRoute(user.role, path))) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function Gated({ path, children }) {
  return (
    <RoleRoute path={path}>
      {children}
    </RoleRoute>
  );
}

/* ─── Routes ─────────────────────────────────────────── */
function AppRoutes() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={loading ? <AppLoader /> : user ? <Navigate to="/" replace /> : <Login />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <SocketProvider>
              <Layout />
            </SocketProvider>
          </ProtectedRoute>
        }
      >
        {/* ── MAIN ── */}
        <Route index element={<Gated path="/"><Dashboard /></Gated>} />
        <Route path="floor-map" element={<Gated path="/floor-map"><Suspense fallback={<PageLoader />}><FloorMap /></Suspense></Gated>} />
        <Route path="floor-map/edit" element={<Gated path="/floor-map/edit"><Suspense fallback={<PageLoader />}><FloorMapEdit /></Suspense></Gated>} />
        <Route path="orders" element={<Gated path="/orders"><Suspense fallback={<PageLoader />}><Orders /></Suspense></Gated>} />
        <Route path="menu" element={<Gated path="/menu"><Suspense fallback={<PageLoader />}><Menu /></Suspense></Gated>} />

        {/* ── MANAGE ── */}
        <Route path="clients" element={<Gated path="/clients"><Suspense fallback={<PageLoader />}><Clients /></Suspense></Gated>} />
        <Route path="inventory" element={<Gated path="/inventory"><Suspense fallback={<PageLoader />}><Inventory /></Suspense></Gated>} />
        <Route path="clients/:id" element={<Gated path="/clients/:id"><Suspense fallback={<PageLoader />}><ClientDetail /></Suspense></Gated>} />
        <Route path="my-restaurant" element={<Gated path="/my-restaurant"><Suspense fallback={<PageLoader />}><MyRestaurant /></Suspense></Gated>} />
        <Route path="reservations" element={<Gated path="/reservations"><Suspense fallback={<PageLoader />}><Reservations /></Suspense></Gated>} />
        <Route path="bills" element={<Gated path="/bills"><Suspense fallback={<PageLoader />}><Bills /></Suspense></Gated>} />
        <Route path="profile" element={<Gated path="/profile"><Suspense fallback={<PageLoader />}><Profile /></Suspense></Gated>} />
        <Route path="subscription-billing" element={<Gated path="/subscription-billing"><Suspense fallback={<PageLoader />}><SubscriptionBilling /></Suspense></Gated>} />

        {/* ── SYSTEM ── */}
        <Route path="settings" element={<Gated path="/settings"><Suspense fallback={<PageLoader />}><Settings /></Suspense></Gated>} />

        {/* ── Legacy ── */}
        <Route path="restaurant-map" element={<Suspense fallback={<PageLoader />}><RestaurantMap /></Suspense>} />
        <Route path="bookings" element={<Gated path="/bookings"><Suspense fallback={<PageLoader />}><Bookings /></Suspense></Gated>} />
        <Route path="employees" element={<Gated path="/employees"><Suspense fallback={<PageLoader />}><Employees /></Suspense></Gated>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
