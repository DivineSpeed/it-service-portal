import { useLocation } from 'react-router-dom';
import { ROUTES } from '../constants/routes';

/**
 * Resolves the "my requests" base path for whichever role shell the current
 * page is rendered under — NewRequestPage and MyRequestsPage are both
 * shared across `/employee`, `/manager`, and `/admin` (an admin still files
 * their own requests under `/admin/my-requests`), so neither can hardcode
 * one base path.
 */
export function useRequestsBasePath() {
  const { pathname } = useLocation();
  if (pathname.startsWith(ROUTES.manager.root)) return ROUTES.manager.requests;
  if (pathname.startsWith(ROUTES.admin.root)) return ROUTES.admin.myRequests;
  return ROUTES.employee.requests;
}
