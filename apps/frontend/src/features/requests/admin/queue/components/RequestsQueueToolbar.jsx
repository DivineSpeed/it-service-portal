import { memo } from 'react';
import { Button, DatePicker, Select, Tooltip } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import ToolbarSearchInput from '../../../../../components/ToolbarSearchInput/ToolbarSearchInput';
import { REQUEST_SORT_BY, SORT_ORDER, DATE_PRESETS } from '../../../../../constants/requests/requestSortFields';
import { NON_DRAFT_REQUEST_STATUSES } from '../../../../../constants/requests/requestStatus';
import './RequestsQueueToolbar.css';

const { RangePicker } = DatePicker;

const PRESET_KEYS = [DATE_PRESETS.H24, DATE_PRESETS.H48, DATE_PRESETS.H96];

function RequestsQueueToolbar({
  search,
  onSearchChange,
  statuses,
  categorySlug,
  requestTypeId,
  assigneeFilter,
  subsidiaryFilter,
  siteFilter,
  categoryOptions,
  typeOptions,
  assigneeOptions,
  subsidiaryOptions,
  siteOptions,
  isDispatcher,
  sortBy,
  sortOrder,
  dateRange,
  datePreset,
  onStatusesChange,
  onCategoryChange,
  onTypeChange,
  onAssigneeChange,
  onSubsidiaryChange,
  onSiteChange,
  onSortBy,
  onToggleSortOrder,
  onDateRangeChange,
  onDatePreset,
  onClearFilters,
  hasActiveFilters,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="req-toolbar">
      <div className="admin-dashboard__toolbar req-toolbar__primary">
        <ToolbarSearchInput id="request-queue-search" placeholder={t('queue.search')} value={search} onChange={onSearchChange} />

        <div className="admin-dashboard__filters">
          <Select
            id="filter-request-statuses"
            mode="multiple"
            placeholder={t('queue.statuses')}
            allowClear
            maxTagCount="responsive"
            style={{ minWidth: 148 }}
            value={statuses}
            onChange={onStatusesChange}
            options={NON_DRAFT_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
          />

          <Select
            id="filter-request-category"
            placeholder={t('queue.category')}
            allowClear
            style={{ width: 136 }}
            value={categorySlug}
            onChange={onCategoryChange}
            options={categoryOptions}
          />

          <Select
            id="filter-request-type"
            placeholder={t('queue.type')}
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ minWidth: 160 }}
            value={requestTypeId}
            onChange={onTypeChange}
            options={typeOptions}
          />

          {isDispatcher && (
            <Select
              id="filter-request-assignee"
              placeholder={t('queue.assignee')}
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ minWidth: 160 }}
              value={assigneeFilter}
              onChange={onAssigneeChange}
              options={[
                { value: '__UNASSIGNED__', label: t('queue.unassigned') },
                ...assigneeOptions,
              ]}
            />
          )}

          {isDispatcher && (
            <>
              <Select
                id="filter-request-subsidiary"
                placeholder={t('queue.subsidiary')}
                allowClear
                style={{ width: 112 }}
                value={subsidiaryFilter}
                onChange={onSubsidiaryChange}
                options={subsidiaryOptions}
              />

              <Select
                id="filter-request-site"
                placeholder={t('queue.site')}
                allowClear
                style={{ width: 96 }}
                value={siteFilter}
                onChange={onSiteChange}
                options={siteOptions}
              />
            </>
          )}

          {hasActiveFilters && (
            <Button type="link" size="small" onClick={onClearFilters} className="req-toolbar__clear">
              {t('queue.clearFilters')}
            </Button>
          )}
        </div>
      </div>

      <div className="req-toolbar__refine-wrap">
        <div className="req-toolbar__refine">
        <span className="req-toolbar__refine-label">{t('queue.submittedRange')}</span>

        <RangePicker
          id="filter-request-submitted-range"
          value={dateRange}
          onChange={onDateRangeChange}
          allowEmpty={[true, true]}
          placeholder={[t('queue.submittedFrom'), t('queue.submittedTo')]}
          size="small"
          style={{ minWidth: 220 }}
          disabledDate={(current, { from }) => (from ? current.isBefore(from, 'day') : false)}
        />

        <div className="req-admin__date-presets">
          {PRESET_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`req-admin__preset-btn${datePreset === key ? ' req-admin__preset-btn--active' : ''}`}
              onClick={() => onDatePreset(key)}
            >
              {t(`queue.datePreset.${key}`)}
            </button>
          ))}
        </div>

        <span className="req-toolbar__refine-divider" aria-hidden />

        <span className="req-toolbar__refine-label">{t('queue.sortBy')}</span>

        <Select
          id="sort-requests-by"
          size="small"
          value={sortBy}
          onChange={onSortBy}
          style={{ width: 140 }}
          options={[
            { value: REQUEST_SORT_BY.SUBMITTED_AT, label: t('sort.submittedAt') },
            { value: REQUEST_SORT_BY.STATUS,       label: t('sort.status') },
            { value: REQUEST_SORT_BY.TITLE,         label: t('sort.title') },
            { value: REQUEST_SORT_BY.CREATED_AT,    label: t('sort.createdAt') },
          ]}
        />

        <Tooltip
          title={sortOrder === SORT_ORDER.ASC ? t('sort.desc') : t('sort.asc')}
          placement="bottom"
        >
          <Button
            id="sort-requests-order-btn"
            size="small"
            icon={sortOrder === SORT_ORDER.ASC ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
            onClick={onToggleSortOrder}
            className="adt__sort-order-btn"
          />
        </Tooltip>
        </div>
      </div>
    </div>
  );
}

export default memo(RequestsQueueToolbar);
