import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';

import {
  DEFAULT_REQUEST_SORT,
  SORT_ORDER,
  DATE_PRESET_RANGES,
} from '../../../../../constants/requests/requestSortFields';

const DATE_DEBOUNCE_MS = 400;

/** Reads the queue's filter state out of the URL once, at mount — lets a
 * link (e.g. the admin dashboard's "Needs Attention"/"Unassigned" cards)
 * land directly on a pre-filtered queue, and makes the current filter set
 * generally shareable/bookmarkable. */
/** [fromISO, toISO] for a DATE_PRESETS key — shared by handleDatePreset and
 * the URL mount-seed below, so a deep link carrying just `?datePreset=48h`
 * (e.g. from the admin dashboard's aging stat cards) resolves to the exact
 * same bounds a manual click on that preset button would. */
function resolveDatePresetRange(preset) {
  const range = DATE_PRESET_RANGES[preset];
  if (!range) return null;
  const now = Date.now();
  return {
    from: range.fromHours != null ? new Date(now - range.fromHours * 3600000).toISOString() : undefined,
    to:   new Date(now - range.toHours * 3600000).toISOString(),
  };
}

function parseInitialFilters(searchParams) {
  return {
    statuses:      searchParams.get('statuses')?.split(',').filter(Boolean) ?? [],
    categorySlug:  searchParams.get('categorySlug') || undefined,
    requestTypeId: searchParams.get('requestTypeId') || undefined,
    unassigned:    searchParams.get('unassigned') === 'true',
    assigneeId:    searchParams.get('assigneeId') || undefined,
    subsidiary:    searchParams.get('subsidiary') || undefined,
    site:          searchParams.get('site') || undefined,
    submittedFrom: searchParams.get('submittedFrom') || undefined,
    submittedTo:   searchParams.get('submittedTo') || undefined,
    sortBy:        searchParams.get('sortBy') || undefined,
    sortOrder:     searchParams.get('sortOrder') || undefined,
    datePreset:    searchParams.get('datePreset') || undefined,
  };
}

/**
 * useRequestsQueueFilters — filter/sort/date-range state for the requests queue,
 * wired to a `usePaginatedQuery` setQuery/setSearch pair.
 */
export function useRequestsQueueFilters({ setQuery, setSearch }) {
  const dateDebounceRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  // Parsed once — re-reading searchParams on every render would fight the
  // sync effect below, which is the one writing the URL from here on.
  const initial = useMemo(() => parseInitialFilters(searchParams), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [statuses, setStatuses] = useState(initial.statuses);
  const [categorySlug, setCategorySlug] = useState(initial.categorySlug);
  const [requestTypeId, setRequestTypeId] = useState(initial.requestTypeId);
  const [assigneeFilter, setAssigneeFilter] = useState(
    initial.unassigned ? '__UNASSIGNED__' : initial.assigneeId,
  );
  const [subsidiaryFilter, setSubsidiaryFilter] = useState(initial.subsidiary);
  const [siteFilter, setSiteFilter] = useState(initial.site);
  const [sortBy, setSortBy] = useState(initial.sortBy ?? DEFAULT_REQUEST_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(initial.sortOrder ?? DEFAULT_REQUEST_SORT.sortOrder);
  const [dateRange, setDateRange] = useState(
    initial.submittedFrom || initial.submittedTo
      ? [initial.submittedFrom ? dayjs(initial.submittedFrom) : null, initial.submittedTo ? dayjs(initial.submittedTo) : null]
      : null,
  );
  const [datePreset, setDatePreset] = useState(initial.datePreset);

  // One-time seed of the actual fetch query from the URL — every handler
  // below keeps `setQuery` and this hook's own UI state in sync from here
  // on, but the very first query (built from usePaginatedQuery's own
  // page/limit-only defaults) doesn't know about URL-derived filters yet.
  // A `datePreset` in the URL takes precedence over raw submittedFrom/To
  // (resolved fresh here, not read literally) so a deep link carrying just
  // `?datePreset=48h` still applies the exact current bracket bounds.
  useEffect(() => {
    const presetRange = initial.datePreset ? resolveDatePresetRange(initial.datePreset) : null;
    setQuery((q) => ({
      ...q,
      statuses:      initial.statuses.length ? initial.statuses : undefined,
      categorySlug:  initial.categorySlug,
      requestTypeId: initial.requestTypeId,
      unassigned:    initial.unassigned || undefined,
      assigneeId:    !initial.unassigned ? initial.assigneeId : undefined,
      subsidiary:    initial.subsidiary,
      site:          initial.site,
      submittedFrom: presetRange?.from ?? initial.submittedFrom,
      submittedTo:   presetRange?.to ?? initial.submittedTo,
      sortBy:        initial.sortBy ?? q.sortBy,
      sortOrder:     initial.sortOrder ?? q.sortOrder,
    }));
    if (presetRange) {
      setDateRange([presetRange.from ? dayjs(presetRange.from) : null, dayjs(presetRange.to)]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keeps the URL reflecting current filter state as it changes, so the
  // queue's filtered view stays shareable/bookmarkable going forward too,
  // not just on the initial load.
  useEffect(() => {
    const params = new URLSearchParams();
    if (statuses.length) params.set('statuses', statuses.join(','));
    if (categorySlug) params.set('categorySlug', categorySlug);
    if (requestTypeId) params.set('requestTypeId', requestTypeId);
    if (assigneeFilter === '__UNASSIGNED__') params.set('unassigned', 'true');
    else if (assigneeFilter) params.set('assigneeId', assigneeFilter);
    if (subsidiaryFilter) params.set('subsidiary', subsidiaryFilter);
    if (siteFilter) params.set('site', siteFilter);
    if (sortBy !== DEFAULT_REQUEST_SORT.sortBy) params.set('sortBy', sortBy);
    if (sortOrder !== DEFAULT_REQUEST_SORT.sortOrder) params.set('sortOrder', sortOrder);
    if (datePreset) {
      params.set('datePreset', datePreset);
    } else if (dateRange) {
      if (dateRange[0]) params.set('submittedFrom', dateRange[0].toISOString());
      if (dateRange[1]) params.set('submittedTo', dateRange[1].toISOString());
    }
    setSearchParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statuses, categorySlug, requestTypeId, assigneeFilter, subsidiaryFilter, siteFilter, sortBy, sortOrder, dateRange, datePreset]);

  const hasActiveFilters = Boolean(
    statuses.length
    || categorySlug
    || requestTypeId
    || assigneeFilter
    || subsidiaryFilter
    || siteFilter
    || dateRange
    || datePreset,
  );

  const handleStatusesChange = useCallback((values) => {
    setStatuses(values ?? []);
    setQuery((q) => ({ ...q, page: 1, statuses: values?.length ? values : undefined }));
  }, [setQuery]);

  const handleCategoryChange = useCallback((value) => {
    setCategorySlug(value);
    setRequestTypeId(undefined);
    setQuery((q) => ({
      ...q,
      page: 1,
      categorySlug: value || undefined,
      requestTypeId: undefined,
    }));
  }, [setQuery]);

  const handleTypeChange = useCallback((value) => {
    setRequestTypeId(value);
    setQuery((q) => ({ ...q, page: 1, requestTypeId: value || undefined }));
  }, [setQuery]);

  const handleAssigneeChange = useCallback((value) => {
    setAssigneeFilter(value);
    setQuery((q) => {
      if (value === '__UNASSIGNED__') {
        return { ...q, page: 1, unassigned: true, assigneeId: undefined };
      }
      return {
        ...q,
        page: 1,
        unassigned: undefined,
        assigneeId: value || undefined,
      };
    });
  }, [setQuery]);

  const handleSubsidiaryChange = useCallback((value) => {
    setSubsidiaryFilter(value);
    setQuery((q) => ({ ...q, page: 1, subsidiary: value || undefined }));
  }, [setQuery]);

  const handleSiteChange = useCallback((value) => {
    setSiteFilter(value);
    setQuery((q) => ({ ...q, page: 1, site: value || undefined }));
  }, [setQuery]);

  const handleSortBy = useCallback((val) => {
    setSortBy(val);
    setQuery((q) => ({ ...q, page: 1, sortBy: val, sortOrder }));
  }, [setQuery, sortOrder]);

  const toggleSortOrder = useCallback(() => {
    const next = sortOrder === SORT_ORDER.ASC ? SORT_ORDER.DESC : SORT_ORDER.ASC;
    setSortOrder(next);
    setQuery((q) => ({ ...q, page: 1, sortOrder: next }));
  }, [setQuery, sortOrder]);

  const applyDateQuery = useCallback((from, to) => {
    setQuery((q) => ({
      ...q,
      page: 1,
      submittedFrom: from ?? undefined,
      submittedTo: to ?? undefined,
    }));
  }, [setQuery]);

  const handleDateRangeChange = useCallback((range) => {
    setDateRange(range);
    setDatePreset(undefined);
    clearTimeout(dateDebounceRef.current);
    dateDebounceRef.current = setTimeout(() => {
      if (!range || (!range[0] && !range[1])) {
        applyDateQuery(undefined, undefined);
        return;
      }
      const from = range[0]?.startOf('day').toISOString();
      const to = range[1]?.endOf('day').toISOString();
      applyDateQuery(from, to);
    }, DATE_DEBOUNCE_MS);
  }, [applyDateQuery]);

  // Disjoint age brackets (aging/overdue), not "submitted in the last Nh" —
  // a dispatcher triage queue wants to surface requests it's been
  // neglecting, not ones that just came in. Each bracket is its own
  // [fromHours, toHours) window so the three presets partition the queue
  // instead of overlapping as nested "older than Nh" supersets.
  const handleDatePreset = useCallback((preset) => {
    const range = resolveDatePresetRange(preset);
    if (!range) return;
    setDatePreset(preset);
    setDateRange([range.from ? dayjs(range.from) : null, dayjs(range.to)]);
    applyDateQuery(range.from, range.to);
  }, [applyDateQuery]);

  const handleClearFilters = useCallback(() => {
    setStatuses([]);
    setCategorySlug(undefined);
    setRequestTypeId(undefined);
    setAssigneeFilter(undefined);
    setSubsidiaryFilter(undefined);
    setSiteFilter(undefined);
    setDateRange(null);
    setDatePreset(undefined);
    setSearch('');
    setQuery((q) => ({
      ...q,
      page: 1,
      statuses: undefined,
      categorySlug: undefined,
      requestTypeId: undefined,
      unassigned: undefined,
      assigneeId: undefined,
      subsidiary: undefined,
      site: undefined,
      submittedFrom: undefined,
      submittedTo: undefined,
      search: undefined,
    }));
  }, [setQuery, setSearch]);

  return useMemo(() => ({
    statuses,
    categorySlug,
    requestTypeId,
    assigneeFilter,
    subsidiaryFilter,
    siteFilter,
    sortBy,
    sortOrder,
    dateRange,
    datePreset,
    hasActiveFilters,
    handleStatusesChange,
    handleCategoryChange,
    handleTypeChange,
    handleAssigneeChange,
    handleSubsidiaryChange,
    handleSiteChange,
    handleSortBy,
    toggleSortOrder,
    handleDateRangeChange,
    handleDatePreset,
    handleClearFilters,
  }), [
    statuses, categorySlug, requestTypeId, assigneeFilter, subsidiaryFilter, siteFilter,
    sortBy, sortOrder, dateRange, datePreset, hasActiveFilters,
    handleStatusesChange, handleCategoryChange, handleTypeChange, handleAssigneeChange,
    handleSubsidiaryChange, handleSiteChange, handleSortBy, toggleSortOrder,
    handleDateRangeChange, handleDatePreset, handleClearFilters,
  ]);
}
