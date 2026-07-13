import { useCallback, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';

import {
  DEFAULT_REQUEST_SORT,
  SORT_ORDER,
  DATE_PRESET_HOURS,
} from '../../../../constants/requestSortFields';

const DATE_DEBOUNCE_MS = 400;

/**
 * useRequestsQueueFilters — filter/sort/date-range state for the requests queue,
 * wired to a `usePaginatedQuery` setQuery/setSearch pair.
 */
export function useRequestsQueueFilters({ setQuery, setSearch }) {
  const dateDebounceRef = useRef(null);

  const [statuses, setStatuses] = useState([]);
  const [categorySlug, setCategorySlug] = useState(undefined);
  const [requestTypeId, setRequestTypeId] = useState(undefined);
  const [assigneeFilter, setAssigneeFilter] = useState(undefined);
  const [subsidiaryFilter, setSubsidiaryFilter] = useState(undefined);
  const [siteFilter, setSiteFilter] = useState(undefined);
  const [sortBy, setSortBy] = useState(DEFAULT_REQUEST_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(DEFAULT_REQUEST_SORT.sortOrder);
  const [dateRange, setDateRange] = useState(null);
  const [datePreset, setDatePreset] = useState(undefined);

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

  // "Older than Nh and still open" (aging/overdue), not "submitted in the
  // last Nh" — a dispatcher triage queue wants to surface requests it's
  // been neglecting, not ones that just came in.
  const handleDatePreset = useCallback((preset) => {
    const hours = DATE_PRESET_HOURS[preset];
    if (!hours) return;
    const cutoff = new Date(Date.now() - hours * 3600000).toISOString();
    setDatePreset(preset);
    setDateRange([null, dayjs(cutoff)]);
    applyDateQuery(undefined, cutoff);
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
