import { memo } from 'react';
import { Table } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  QUEUE_SCROLL_X_ADMIN,
  QUEUE_SCROLL_X_DISPATCHER,
} from '../utils/requestQueueUtils';

function RequestsQueueTable({
  data,
  columns,
  loading,
  meta,
  isDispatcher,
  rowSelection,
  onPageChange,
  onRow,
}) {
  const { t } = useTranslation();

  return (
    <div className="admin-dashboard__table-wrap">
      <Table
        id="requests-queue-table"
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        rowSelection={rowSelection}
        onRow={onRow}
        scroll={{ x: isDispatcher ? QUEUE_SCROLL_X_DISPATCHER : QUEUE_SCROLL_X_ADMIN }}
        pagination={{
          current:         meta.page,
          pageSize:        meta.limit,
          total:           meta.total,
          showSizeChanger: false,
          showTotal:       (total, range) => t('common:table.totalRange', {
            from: range[0], to: range[1], total, noun: t('common:table.nouns.requests'),
          }),
          onChange:        onPageChange,
        }}
      />
    </div>
  );
}

export default memo(RequestsQueueTable);
