import { memo } from 'react';
import { Table } from 'antd';

function UsersTable({
  users,
  columns,
  loading,
  currentUserId,
  rowSelection,
  meta,
  onPageChange,
}) {
  return (
    <div className="admin-dashboard__table-wrap">
      <Table
        id="users-table"
        rowKey="id"
        columns={columns}
        dataSource={users}
        loading={loading}
        scroll={{ x: 1100 }}
        rowSelection={rowSelection}
        rowClassName={(r) => (r.id === currentUserId ? 'adt__row--self' : '')}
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

export default memo(UsersTable);
