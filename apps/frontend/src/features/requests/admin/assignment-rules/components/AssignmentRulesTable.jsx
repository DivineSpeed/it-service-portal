import { memo } from 'react';
import { Table } from 'antd';
import { useTranslation } from 'react-i18next';

function AssignmentRulesTable({ data, columns, loading, meta, onPageChange }) {
  const { t } = useTranslation();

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
          showTotal:       (total, range) => t('common:table.totalRange', {
            from: range[0], to: range[1], total, noun: t('common:table.nouns.rules'),
          }),
          onChange:        onPageChange,
        }}
      />
    </div>
  );
}

export default memo(AssignmentRulesTable);
