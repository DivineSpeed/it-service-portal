/**
 * usePaginatedQuery — paginated list hook backed by TanStack React Query.
 *
 * Same API as before; fetch/cache/refetch now delegate to React Query.
 *
 * Usage:
 *   const { data, meta, loading, search, setSearch, setQuery, refetch } =
 *     usePaginatedQuery(getUsers, {
 *       queryKey: queryKeys.users.root,
 *       msgApi,
 *       errorMsg: t('error.loadFailed'),
 *     });
 *
 * @param {Function} fetchFn   — (params) → Promise<{ data, meta }>
 * @param {object}   options
 * @param {string[]} options.queryKey   — root cache key (required)
 * @param {object}   [options.msgApi]
 * @param {string}   [options.errorMsg]
 * @param {object}   [options.defaults]
 */

import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const SEARCH_DEBOUNCE_MS = 380;
const EMPTY_META = { total: 0, page: 1, limit: 20, totalPages: 1 };

export function usePaginatedQuery(fetchFn, { queryKey, msgApi, errorMsg, defaults = {} } = {}) {
  if (!queryKey?.length) {
    throw new Error('usePaginatedQuery requires options.queryKey (see constants/queryKeys.js)');
  }

  const queryClient = useQueryClient();
  const [query, setQuery]   = useState({ page: 1, limit: 20, ...defaults });
  const [search, setSearch]   = useState('');
  const lastErrorRef        = useRef(null);

  // Debounced search → resets to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: search.trim() || undefined }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: result, isFetching, isLoading, isPending, error } = useQuery({
    queryKey: [...queryKey, query],
    queryFn:  () => fetchFn(query),
    placeholderData: (previous) => previous,
  });

  useEffect(() => {
    if (!error || error === lastErrorRef.current) return;
    lastErrorRef.current = error;
    const msg = error?.response?.data?.error?.message ?? errorMsg ?? 'Failed to load data';
    msgApi?.error(msg);
  }, [error, msgApi, errorMsg]);

  function refetch() {
    return queryClient.invalidateQueries({ queryKey });
  }

  return {
    data:    result?.data ?? [],
    meta:    result?.meta ?? { ...EMPTY_META, page: query.page, limit: query.limit },
    // isLoading: first load only — avoids table spinner flash on pagination/filter refetch
    loading: isLoading || (isPending && !result),
    fetching: isFetching,
    search,
    setSearch,
    setQuery,
    refetch,
  };
}
