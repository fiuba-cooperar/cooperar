import { Navigate, Outlet, useLocation } from 'react-router';
import { Role } from '@/api/generated/model';
import { SessionFrame, type SessionFrameKind } from './SessionFrame';
import { useAuth } from './useAuth';

/** The routes of each role hang from that role's panel layout; the ones open to any account, from the account's. */
const FRAMES: Record<Role, SessionFrameKind> = {
  [Role.ADMIN]: 'admin',
  [Role.COOPERATIVE]: 'cooperative',
};

/**
 * Route guard: sends anonymous visitors to the login and shows "access denied" to the wrong role. Without a role,
 * any signed-in account gets in.
 */
export function RequireRole({ role }: { role?: Role }) {
  const { status, user } = useAuth();
  const location = useLocation();

  // The layouts below need the account (its organizations, its name), so the frame of the panel waits for the session.
  if (status === 'loading') return <SessionFrame kind={role ? FRAMES[role] : 'account'} />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  // The forbidden page lives in the public layout, since a panel layout may wrap the guarded routes.
  if (role && user.role !== role) return <Navigate to="/forbidden" replace />;
  return <Outlet />;
}
