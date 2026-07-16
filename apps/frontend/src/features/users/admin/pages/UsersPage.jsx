/**
 * UsersPage — User Management (Sprint 1, Module 3).
 *
 * Orchestrates data fetching, filters, bulk actions, and modals.
 * Presentation is split into UsersToolbar, UsersTable, and useUsersColumns.
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';

import RoleChangeModal  from '../../../../components/RoleChangeModal/RoleChangeModal';
import UserDetailDrawer from '../../../../components/UserDetailDrawer/UserDetailDrawer';
import BulkActionBar    from '../components/BulkActionBar';
import UsersToolbar     from '../components/UsersToolbar';
import UsersTable       from '../components/UsersTable';
import { useBulkUserActions } from '../hooks/useBulkUserActions';
import { useUsersColumns }    from '../hooks/useUsersColumns';

import { useApiAction }      from '../../../../hooks/useApiAction';
import { usePaginatedQuery } from '../../../../hooks/usePaginatedQuery';
import { useRoleOptions }    from '../../../../hooks/useRoleOptions';
import useAuthStore          from '../../../../store/authStore';
import { isAdminManager }    from '../../../../constants/roles';
import { queryKeys }         from '../../../../constants/queryKeys';
import { useInvalidateUserCaches } from '../../../../hooks/useInvalidateUserCaches';

import { getUsers, getDepartments } from '../../../../services/usersService';
import { SORT_BY, SORT_ORDER, DEFAULT_SORT } from '../../../../constants/sortFields';
import { excludeSelf } from '../../../../utils/selection';

import './UsersPage.css';

export default function UsersPage() {
  const { t } = useTranslation('users');
  const [searchParams] = useSearchParams();
  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const currentUserId = useAuthStore((s) => s.user?.id);
  const canChangeRole = useAuthStore((s) => isAdminManager(s.user?.role));
  const roleFilterOptions = useRoleOptions();
  const invalidateUserCaches = useInvalidateUserCaches();

  const initialHasManager = searchParams.get('hasManager') ?? undefined;

  const { data: rawUsers, meta, loading, search, setSearch, setQuery } =
    usePaginatedQuery(getUsers, {
      queryKey: queryKeys.users.root,
      msgApi,
      errorMsg: t('error.loadFailed'),
      defaults: initialHasManager ? { hasManager: initialHasManager } : {},
    });

  const refreshUsers = useCallback(() => {
    invalidateUserCaches();
  }, [invalidateUserCaches]);

  const [sortBy,    setSortBy]    = useState(DEFAULT_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState(DEFAULT_SORT.sortOrder);

  const users = useMemo(() => {
    if (!rawUsers.length || sortBy !== SORT_BY.FULL_NAME) return rawUsers;
    const self = rawUsers.find((u) => u.id === currentUserId);
    const rest = rawUsers.filter((u) => u.id !== currentUserId);
    return self ? [self, ...rest] : rest;
  }, [rawUsers, currentUserId, sortBy]);

  const [deptOptions,   setDeptOptions]   = useState([]);
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [hasManagerFilter, setHasManagerFilter] = useState(initialHasManager);

  useEffect(() => {
    getDepartments()
      .then((depts) => setDeptOptions(depts.map((d) => ({ label: d, value: d }))))
      .catch(() => {});
  }, []);

  const [roleModal, setRoleModal] = useState({ open: false, user: null });
  const [drawer,    setDrawer]    = useState({ open: false, user: null });

  const [selectedKeys, setSelectedKeys] = useState([]);
  const bulkSelectedIds = useMemo(
    () => excludeSelf(selectedKeys, currentUserId),
    [selectedKeys, currentUserId],
  );

  const handleBulkAction = useBulkUserActions({
    selectedKeys,
    currentUserId,
    msgApi,
    t,
    onClear: () => setSelectedKeys([]),
  });

  const handleRoleFilter = useCallback((val) => {
    setQuery((q) => ({ ...q, page: 1, role: val }));
  }, [setQuery]);

  const handleStatusFilter = useCallback((val) => {
    setQuery((q) => ({ ...q, page: 1, isActive: val }));
  }, [setQuery]);

  const handleDeptFilter = useCallback((depts) => {
    setSelectedDepts(depts);
    setQuery((q) => ({ ...q, page: 1, department: depts.length ? depts : undefined }));
  }, [setQuery]);

  const handleHasManagerFilter = useCallback((val) => {
    setHasManagerFilter(val);
    setQuery((q) => ({ ...q, page: 1, hasManager: val }));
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

  const handleViewUser = useCallback((user) => {
    setDrawer({ open: true, user });
  }, []);

  const handleChangeRole = useCallback((user) => {
    setRoleModal({ open: true, user });
  }, []);

  const columns = useUsersColumns({
    currentUserId,
    canChangeRole,
    run,
    refreshUsers,
    onViewUser:   handleViewUser,
    onChangeRole: handleChangeRole,
  });

  const rowSelection = useMemo(() => ({
    selectedRowKeys: selectedKeys,
    onChange:        setSelectedKeys,
    getCheckboxProps: (r) => ({ disabled: r.id === currentUserId }),
  }), [selectedKeys, currentUserId]);

  const handlePageChange = useCallback((p) => {
    setQuery((q) => ({ ...q, page: p }));
  }, [setQuery]);

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <UsersToolbar
        search={search}
        onSearchChange={setSearch}
        roleFilterOptions={roleFilterOptions}
        sortBy={sortBy}
        sortOrder={sortOrder}
        selectedDepts={selectedDepts}
        deptOptions={deptOptions}
        hasManagerFilter={hasManagerFilter}
        onRoleFilter={handleRoleFilter}
        onStatusFilter={handleStatusFilter}
        onDeptFilter={handleDeptFilter}
        onHasManagerFilter={handleHasManagerFilter}
        onSortBy={handleSortBy}
        onToggleSortOrder={toggleSortOrder}
      />

      <BulkActionBar
        count={bulkSelectedIds.length}
        selectedIds={bulkSelectedIds}
        canChangeRole={canChangeRole}
        onClear={() => setSelectedKeys([])}
        onBulkAction={handleBulkAction}
      />

      <UsersTable
        users={users}
        columns={columns}
        loading={loading}
        currentUserId={currentUserId}
        rowSelection={rowSelection}
        meta={meta}
        onPageChange={handlePageChange}
      />

      <RoleChangeModal
        open={roleModal.open}
        user={roleModal.user}
        onClose={() => setRoleModal({ open: false, user: null })}
        onSuccess={() => { setRoleModal({ open: false, user: null }); refreshUsers(); }}
      />

      <UserDetailDrawer
        open={drawer.open}
        user={drawer.user}
        onClose={() => setDrawer({ open: false, user: null })}
        onManagerSaved={(updatedUser) => {
          if (updatedUser) setDrawer((d) => ({ ...d, user: updatedUser }));
          refreshUsers();
        }}
        onProfileSaved={(updatedUser) => {
          if (updatedUser) setDrawer((d) => ({ ...d, user: updatedUser }));
          refreshUsers();
        }}
      />
    </div>
  );
}
