import { Outlet, useNavigate } from 'react-router-dom';
import { ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (isLoading) return null;

  if (!isAuthenticated) {
    navigate('/login', { replace: true });
    return null;
  }

  return <>{children}</>;
}

export function RoleRoute({ roles }: { roles: string[] }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    navigate('/login', { replace: true });
    return null;
  }

  if (roles.indexOf(user.role) === -1) {
    navigate('/unauthorized', { replace: true });
    return null;
  }

  return <Outlet />;
}
