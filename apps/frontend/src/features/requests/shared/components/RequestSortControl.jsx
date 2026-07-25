/**
 * RequestSortControl — compact "Sort by" Select + ascending/descending toggle,
 * shared by MyRequestsPage/ApprovalHistoryPage. Deliberately smaller than the
 * dispatcher queue's full RequestsQueueToolbar (category/assignee/subsidiary/
 * site filters don't apply to these self-scoped lists) rather than importing
 * that heavier component just for its sort widget.
 */

import { Button, Select, Tooltip } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import { SORT_ORDER } from '../../../../constants/requests/requestSortFields';

export default function RequestSortControl({ sortBy, sortOrder, options, onSortBy, onToggleSortOrder }) {
  const { t } = useTranslation('requests');

  // A single-field list has nothing to actually choose between — show its
  // label as plain text instead of a dropdown that can't change anything.
  const single = options.length === 1;

  return (
    <div className="admin-dashboard__filters">
      <span className="req-toolbar__refine-label">
        {single ? options[0].label : t('queue.sortBy')}
      </span>
      {!single && (
        <Select
          size="small"
          value={sortBy}
          onChange={onSortBy}
          style={{ width: 140 }}
          options={options}
        />
      )}
      <Tooltip
        title={sortOrder === SORT_ORDER.ASC ? t('sort.desc') : t('sort.asc')}
        placement="bottom"
      >
        <Button
          size="small"
          icon={sortOrder === SORT_ORDER.ASC ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
          onClick={onToggleSortOrder}
          className="adt__sort-order-btn"
        />
      </Tooltip>
    </div>
  );
}
