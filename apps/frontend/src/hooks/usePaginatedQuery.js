/**
 * usePaginatedQuery — generic paginated data fetching hook.
 *
 * Every list page (users, requests, articles…) has the same pattern:
 * query state, fetch on change, debounced search, loading flag, refetch.
 * This hook owns that pattern so it's never duplicated.
 *
 * Usage:
 *   const { data, meta, loading, search, setSearch, setQuery, refetch } =
 *     usePaginatedQuery(getUsers, { msgApi, errorMsg: t('error.loadFailed') });
 *
 * @param {Function} fetchFn   — service function: (params) → Promise<{ data, meta }>
 * @param {object}   options
 * @param {object}   [options.msgApi]    — Ant Design message API for error display
 * @param {string}   [options.errorMsg]  — fallback error string
 * @param {object}   [options.defaults]  — extra default query params
 */

import { useState, useEffect, useRef } from 'react';

export function usePaginatedQuery(fetchFn, { msgApi, errorMsg, defaults = {} } = {}) {
  const [query,   setQuery]   = useState({ page: 1, limit: 20, ...defaults });
  const [data,    setData]    = useState([]);
  const [meta,    setMeta]    = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [search,  setSearch]  = useState('');
  const [tick,    setTick]    = useState(0);   // F3: dedicated refetch trigger
  const searchTimer = useRef(null);
  const gen         = useRef(0);   // generation counter — stale responses are dropped

  // Main fetch effect — runs whenever query or tick changes
  useEffect(() => {
    const current = ++gen.current;
    setLoading(true);

    fetchFn(query)
      .then(({ data: d, meta: m }) => {
        if (current !== gen.current) return;   // stale — discard
        setData(d);
        setMeta(m);
      })
      .catch((err) => {
        if (current !== gen.current) return;
        const msg = err?.response?.data?.error?.message ?? errorMsg ?? 'Failed to load data';
        msgApi?.error(msg);
      })
      .finally(() => {
        if (current === gen.current) setLoading(false);
      });
  }, [query, tick]);   // fetchFn is stable (imported from service module)

  // Debounced search → updates query.search after 380ms idle
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: search.trim() || undefined }));
    }, 380);
    return () => clearTimeout(searchTimer.current);
  }, [search]);

  // F3: explicit tick increment instead of object-spread hack
  function refetch() { setTick((t) => t + 1); }

  return { data, meta, loading, search, setSearch, setQuery, refetch };
}
