import { Input, Select, Tooltip, Button } from 'antd';
import { SearchOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { SORT_BY, SORT_ORDER } from '../../../../constants/sortFields';

export default function UsersToolbar({
  search,
  onSearchChange,
  roleFilterOptions,
  sortBy,
  sortOrder,
  selectedDepts,
  deptOptions,
  hasManagerFilter,
  onRoleFilter,
  onStatusFilter,
  onDeptFilter,
  onHasManagerFilter,
  onSortBy,
  onToggleSortOrder,
}) {
  const { t } = useTranslation('users');

  return (
    <div className="admin-dashboard__toolbar">
      <Input
        id="user-search"
        prefix={<SearchOutlined className="adt__search-icon" />}
        placeholder={t('search')}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        allowClear
        className="admin-dashboard__search"
      />

      <div className="admin-dashboard__filters">
        <Select
          id="filter-role"
          placeholder={t('filterRole')}
          allowClear
          style={{ width: 155 }}
          onChange={onRoleFilter}
          options={roleFilterOptions}
        />

        <Select
          id="filter-status"
          placeholder={t('filterStatus')}
          allowClear
          style={{ width: 130 }}
          onChange={onStatusFilter}
          options={[
            { value: 'true',  label: t('statusActive') },
            { value: 'false', label: t('statusInactive') },
          ]}
        />

        <Select
          id="filter-department"
          mode="multiple"
          placeholder={t('filter.departments')}
          allowClear
          maxTagCount="responsive"
          style={{ minWidth: 170 }}
          value={selectedDepts}
          onChange={onDeptFilter}
          options={deptOptions}
        />

        <Select
          id="filter-has-manager"
          placeholder={t('filter.noManager')}
          allowClear
          style={{ width: 200 }}
          value={hasManagerFilter}
          onChange={onHasManagerFilter}
          options={[
            { value: 'false', label: t('filter.noManager') },
            { value: 'true',  label: t('filter.hasManager') },
          ]}
        />

        <Select
          id="sort-by"
          value={sortBy}
          onChange={onSortBy}
          style={{ width: 155 }}
          options={[
            { value: SORT_BY.FULL_NAME,   label: t('sort.fullName') },
            { value: SORT_BY.DEPARTMENT,  label: t('sort.department') },
            { value: SORT_BY.ROLE,        label: t('sort.role') },
            { value: SORT_BY.IS_ACTIVE,   label: t('sort.isActive') },
            { value: SORT_BY.LAST_LOGIN,  label: t('sort.lastLoginAt') },
            { value: SORT_BY.CREATED_AT,  label: t('sort.createdAt') },
          ]}
        />

        <Tooltip title={sortOrder === SORT_ORDER.ASC ? t('sort.desc') : t('sort.asc')} placement="bottom">
          <Button
            id="sort-order-btn"
            icon={sortOrder === SORT_ORDER.ASC ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
            onClick={onToggleSortOrder}
            className="adt__sort-order-btn"
          />
        </Tooltip>
      </div>
    </div>
  );
}
