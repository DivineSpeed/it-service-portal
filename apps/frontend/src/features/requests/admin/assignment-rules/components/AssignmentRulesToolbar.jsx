import { Button, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import ToolbarSearchInput from '../../../../../components/ToolbarSearchInput/ToolbarSearchInput';

export default function AssignmentRulesToolbar({
  search,
  onSearchChange,
  subsidiaryFilter,
  subsidiaryOptions,
  onSubsidiaryFilter,
  onAdd,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="admin-dashboard__toolbar">
      <ToolbarSearchInput id="assignment-rules-search" placeholder={t('rules.search')} value={search} onChange={onSearchChange} />

      <div className="admin-dashboard__filters">
        <Select
          id="filter-rule-subsidiary"
          placeholder={t('queue.subsidiary')}
          allowClear
          style={{ width: 155 }}
          value={subsidiaryFilter}
          onChange={onSubsidiaryFilter}
          options={subsidiaryOptions}
        />

        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
          {t('rules.addRule')}
        </Button>
      </div>
    </div>
  );
}
