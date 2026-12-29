import { Outlet, useNavigate } from 'react-router-dom';
import { ReactNode, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isLoading, isAuthenticated, navigate]);

  if (isLoading) return null;
  if (!isAuthenticated) return null;

  return <>{children}</>;
}

export function RoleRoute({ roles }: { roles: string[] }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }
    if (roles.indexOf(user.role) === -1) {
      navigate('/unauthorized', { replace: true });
    }
  }, [user, roles, navigate]);

  if (!user) return null;
  if (roles.indexOf(user.role) === -1) return null;

  return <Outlet />;
}
