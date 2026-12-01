import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Store from './pages/Store';
import AuthPage from './pages/AuthPage';
import GameDetails from './pages/GameDetails';
import CartPage from './pages/CartPage';
import CollectionPage from './pages/CollectionPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import OrderPage from './pages/OrderPage';

function RequireAuth({ children }) { const { user, loading } = useAuth(); const location = useLocation(); if (loading) return <div className="loading-page">Opening your vault…</div>; return user ? children : <Navigate to="/login" state={{ from: location.pathname }} replace />; }
function RequireAdmin({ children }) { const { user, loading } = useAuth(); const location = useLocation(); if (loading) return <div className="loading-page">Opening your vault…</div>; if (!user) return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />; return user.role === 'admin' ? children : <Navigate to="/" replace />; }

export default function App() {
  return <Routes>
    <Route element={<Layout />}>
      <Route index element={<Store />} />
      <Route path="login" element={<AuthPage mode="login" />} />
      <Route path="admin/login" element={<AuthPage mode="admin" />} />
      <Route path="register" element={<AuthPage mode="register" />} />
      <Route path="games/:id" element={<GameDetails />} />
      <Route path="cart" element={<RequireAuth><CartPage /></RequireAuth>} />
      <Route path="library" element={<RequireAuth><CollectionPage kind="library" /></RequireAuth>} />
      <Route path="wishlist" element={<RequireAuth><CollectionPage kind="wishlist" /></RequireAuth>} />
      <Route path="orders/:id" element={<RequireAuth><OrderPage /></RequireAuth>} />
      <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
      <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      <Route path="*" element={<div className="empty-page"><h1>Lost in the vault?</h1><p>That page does not exist.</p><a className="button-primary" href="/">Back to the store</a></div>} />
    </Route>
  </Routes>;
}
