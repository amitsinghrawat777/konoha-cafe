import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/Layout/Layout';

/* ─── Eagerly loaded ─────────────────────────────────── */
import Login     from './pages/Login';
import Dashboard from './pages/Dashboard';

/* ─── Lazily loaded pages ────────────────────────────── */
const FloorMap      = lazy(() => import('./pages/FloorMap'));
const FloorMapEdit  = lazy(() => import('./pages/FloorMapEdit'));
const Orders        = lazy(() => import('./pages/Orders'));
const Menu          = lazy(() => import('./pages/Menu'));
const Clients       = lazy(() => import('./pages/Clients'));
const ClientDetail  = lazy(() => import('./pages/ClientDetail'));
const MyRestaurant  = lazy(() => import('./pages/MyRestaurant'));
const Reservations  = lazy(() => import('./pages/Reservations'));
const Settings      = lazy(() => import('./pages/Settings'));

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

/* ─── Route guard ─────────────────────────────────────── */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLoader />;
  return user ? children : <Navigate to="/login" replace />;
}

/* ─── Routes ─────────────────────────────────────────── */
function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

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
        <Route index              element={<Dashboard />} />
        <Route path="floor-map"   element={<Suspense fallback={<PageLoader />}><FloorMap /></Suspense>} />
        <Route path="floor-map/edit" element={<Suspense fallback={<PageLoader />}><FloorMapEdit /></Suspense>} />
        <Route path="orders"      element={<Suspense fallback={<PageLoader />}><Orders /></Suspense>} />
        <Route path="menu"        element={<Suspense fallback={<PageLoader />}><Menu /></Suspense>} />

        {/* ── MANAGE ── */}
        <Route path="clients"           element={<Suspense fallback={<PageLoader />}><Clients /></Suspense>} />
        <Route path="clients/:id"       element={<Suspense fallback={<PageLoader />}><ClientDetail /></Suspense>} />
        <Route path="my-restaurant"     element={<Suspense fallback={<PageLoader />}><MyRestaurant /></Suspense>} />
        <Route path="reservations"  element={<Suspense fallback={<PageLoader />}><Reservations /></Suspense>} />

        {/* ── SYSTEM ── */}
        <Route path="settings"  element={<Suspense fallback={<PageLoader />}><Settings /></Suspense>} />

        {/* ── Legacy ── */}
        <Route path="restaurant-map" element={<Suspense fallback={<PageLoader />}><RestaurantMap /></Suspense>} />
        <Route path="bookings"       element={<Suspense fallback={<PageLoader />}><Bookings /></Suspense>} />
        <Route path="employees"      element={<Suspense fallback={<PageLoader />}><Employees /></Suspense>} />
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
