import { memo } from 'react';
import { Table } from 'antd';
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
          onChange:        onPageChange,
        }}
      />
    </div>
  );
}

export default memo(RequestsQueueTable);
