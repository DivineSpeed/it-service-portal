import { memo } from 'react';
import { Table } from 'antd';
import { useTranslation } from 'react-i18next';

function UsersTable({
  users,
  columns,
  loading,
  currentUserId,
  rowSelection,
  meta,
  onPageChange,
}) {
  const { t } = useTranslation();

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
          showTotal:       (total, range) => t('common:table.totalRange', {
            from: range[0], to: range[1], total, noun: t('common:table.nouns.users'),
          }),
          onChange:        onPageChange,
        }}
      />
    </div>
  );
}

export default memo(UsersTable);
