import { useState, useEffect } from 'react';
import { Spin } from 'antd';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';

/**
 * Verifies the session cookie on every app mount.
 *
 * Problem it solves:
 *   localStorage still contains { user } after a cookie expires or is revoked.
 *   Without this guard, the app briefly shows authenticated UI before the first
 *   API call fails and triggers a redirect — a confusing "flash".
 *
 * Behaviour:
 *   - Not authenticated → skip check, render immediately.
 *   - Authenticated → GET /auth/me:
 *       200: refresh user profile (picks up role changes, etc.)
 *       401: clear store → RequireAuth in router redirects to /login
 *   - Shows a spinner for the ~100-300ms the check takes.
 */
export default function SessionGuard({ children }) {
  const [checking, setChecking] = useState(true);

  // Read initial values — intentionally not in deps (mount-only check)
  const isAuthenticated = useAuthStore.getState().isAuthenticated;
  const { updateUser, logout } = useAuthStore.getState();

  useEffect(() => {
    if (!isAuthenticated) {
      setChecking(false);
      return;
    }

    api.get('/auth/me')
      .then(({ data }) => updateUser(data.data))  // refresh profile from server
      .catch(() => logout())                       // expired/revoked → clear state
      .finally(() => setChecking(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps — mount-only

  // Brief spinner while the /me check runs (authenticated users only)
  if (checking && isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--color-surface-page)',
      }}>
        <Spin size="large" />
      </div>
    );
  }

  return children;
}
