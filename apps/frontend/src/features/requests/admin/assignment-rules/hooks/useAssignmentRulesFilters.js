import { useCallback, useMemo, useState } from 'react';

const PAGE_SIZE = 10;

/**
 * Client-side search/subsidiary-filter/pagination over the full rule list —
 * routing rules are a small, bounded dataset (per-subsidiary/site), so this
 * never hits the server per filter change unlike the paginated request/user
 * lists elsewhere in the app.
 */
export function useAssignmentRulesFilters(rules) {
  const [search, setSearch] = useState('');
  const [subsidiaryFilter, setSubsidiaryFilter] = useState(undefined);
  const [page, setPage] = useState(1);

  const filteredRules = useMemo(() => {
    let list = rules;
    const q = search.trim().toLowerCase();

    if (q) {
      list = list.filter((r) =>
        r.subsidiary.toLowerCase().includes(q)
        || r.site.toLowerCase().includes(q)
        || r.assignee?.fullName?.toLowerCase().includes(q),
      );
    }

    if (subsidiaryFilter) {
      list = list.filter((r) => r.subsidiary === subsidiaryFilter);
    }

    return list;
  }, [rules, search, subsidiaryFilter]);

  const paginatedRules = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRules.slice(start, start + PAGE_SIZE);
  }, [filteredRules, page]);

  const meta = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    total: filteredRules.length,
  }), [page, filteredRules.length]);

  const handleSearchChange = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSubsidiaryFilter = useCallback((value) => {
    setSubsidiaryFilter(value);
    setPage(1);
  }, []);

  return {
    search, subsidiaryFilter, paginatedRules, meta, setPage,
    handleSearchChange, handleSubsidiaryFilter,
  };
}
