import { memo } from 'react';
import { Table } from 'antd';

function AssignmentRulesTable({ data, columns, loading, meta, onPageChange }) {
  return (
    <div className="admin-dashboard__table-wrap">
      <Table
        id="assignment-rules-table"
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        tableLayout="fixed"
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

export default memo(AssignmentRulesTable);
