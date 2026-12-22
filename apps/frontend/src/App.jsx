import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import api from './lib/api.js';
import { ToastProvider } from './components/ui/ToastProvider.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { AuthProvider, useAuth } from './features/auth/AuthContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ListingsPage from './pages/ListingsPage.jsx';
import RequestsPage from './pages/RequestsPage.jsx';
import PickupsPage from './pages/PickupsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ImpactPage from './pages/ImpactPage.jsx';
import DonorDashboardPage from './pages/DonorDashboardPage.jsx';
import NgoDashboardPage from './pages/NgoDashboardPage.jsx';
import VolunteerDashboardPage from './pages/VolunteerDashboardPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export function AppRoutes() {
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api
      .get('/notifications')
      .then((res) => setUnreadCount(res.data?.data?.unreadCount || 0))
      .catch(() => {});
  }, [user]);

  return (
    <AppLayout user={user} unreadCount={unreadCount} onLogout={logout}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/listings" element={<ListingsPage />} />
        <Route path="/impact" element={<ImpactPage />} />

        <Route
          path="/requests"
          element={
            <ProtectedRoute allowedRoles={['DONOR', 'NGO', 'ADMIN']}>
              <RequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pickups"
          element={
            <ProtectedRoute allowedRoles={['DONOR', 'NGO', 'VOLUNTEER', 'ADMIN']}>
              <PickupsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage onUnreadChange={setUnreadCount} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor"
          element={
            <ProtectedRoute allowedRoles={['DONOR']}>
              <DonorDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo"
          element={
            <ProtectedRoute allowedRoles={['NGO']}>
              <NgoDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/volunteer"
          element={
            <ProtectedRoute allowedRoles={['VOLUNTEER']}>
              <VolunteerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<LandingPage />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
