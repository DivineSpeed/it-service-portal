import { Button, Input, Select } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const SUBSIDIARY_OPTIONS = [
  { value: 'DICK', label: 'DICK' },
  { value: 'PGH', label: 'PGH' },
];

export default function AssignmentRulesToolbar({
  search,
  onSearchChange,
  subsidiaryFilter,
  onSubsidiaryFilter,
  onAdd,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="admin-dashboard__toolbar">
      <Input
        id="assignment-rules-search"
        prefix={<SearchOutlined className="adt__search-icon" />}
        placeholder={t('rules.search')}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        allowClear
        className="admin-dashboard__search"
      />

      <div className="admin-dashboard__filters">
        <Select
          id="filter-rule-subsidiary"
          placeholder={t('queue.subsidiary')}
          allowClear
          style={{ width: 155 }}
          value={subsidiaryFilter}
          onChange={onSubsidiaryFilter}
          options={SUBSIDIARY_OPTIONS}
        />

        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
          {t('rules.addRule')}
        </Button>
      </div>
    </div>
  );
}
