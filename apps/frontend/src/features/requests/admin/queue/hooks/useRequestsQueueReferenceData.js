import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAssignableItAdmins } from '../../../../../hooks/useAssignableItAdmins';
import { queryKeys } from '../../../../../constants/queryKeys';
import { getSubsidiaries, getSites } from '../../../../../services/usersService';
import { getRequestCatalog } from '../../../../../services/requests/requestCategoriesService';

/**
 * Filter-dropdown reference data for the queue toolbar (catalog categories/
 * types, assignable IT admins, subsidiaries, sites) — split out of
 * RequestsQueuePage so the page stays focused on the queue's own state.
 */
export function useRequestsQueueReferenceData(categorySlug) {
  const { adminOptions } = useAssignableItAdmins();

  const { data: catalog = [] } = useQuery({
    queryKey: queryKeys.requestCategories.catalog,
    queryFn: getRequestCatalog,
    staleTime: 60_000,
  });

  const { data: subsidiaries = [] } = useQuery({
    queryKey: queryKeys.users.subsidiaries,
    queryFn: getSubsidiaries,
    staleTime: 60_000,
  });

  const { data: sites = [] } = useQuery({
    queryKey: queryKeys.users.sites,
    queryFn: getSites,
    staleTime: 60_000,
  });

  const subsidiaryOptions = useMemo(
    () => subsidiaries.map((s) => ({ value: s, label: s })),
    [subsidiaries],
  );

  const siteOptions = useMemo(
    () => sites.map((s) => ({ value: s, label: s })),
    [sites],
  );

  const categoryOptions = useMemo(
    () => catalog.map((c) => ({ value: c.slug, label: c.name })),
    [catalog],
  );

  const typeOptions = useMemo(() => {
    const items = [];
    for (const cat of catalog) {
      for (const type of (cat.requestTypes ?? [])) {
        if (categorySlug && cat.slug !== categorySlug) continue;
        items.push({ value: type.id, label: `${cat.name} — ${type.name}` });
      }
    }
    return items;
  }, [catalog, categorySlug]);

  return { adminOptions, categoryOptions, typeOptions, subsidiaryOptions, siteOptions };
}
