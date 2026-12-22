import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { Spinner, Alert } from '../components/ui/index.jsx';

export function roleHomePath(role) {
  switch (role) {
    case 'DONOR':
      return '/donor';
    case 'NGO':
      return '/ngo';
    case 'VOLUNTEER':
      return '/volunteer';
    case 'ADMIN':
      return '/admin';
    default:
      return '/';
  }
}

export function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Checking authentication..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <Alert type="error" title="Access Denied">
          Your role ({user.role}) does not have permission to view this page.
        </Alert>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
