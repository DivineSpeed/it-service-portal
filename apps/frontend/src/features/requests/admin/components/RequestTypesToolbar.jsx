import { Input, Select, Switch, Tooltip } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

export default function RequestTypesToolbar({
  search,
  onSearchChange,
  presetFilter,
  onPresetFilterChange,
  presetOptions,
  showInactive,
  onShowInactiveChange,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="admin-dashboard__toolbar">
      <Input
        prefix={<SearchOutlined className="adt__search-icon" />}
        placeholder={t('catalog.searchTypes')}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        allowClear
        className="admin-dashboard__search"
      />

      <div className="admin-dashboard__filters">
        <Select
          placeholder={t('catalog.preset')}
          style={{ width: 240 }}
          allowClear
          value={presetFilter}
          options={presetOptions}
          onChange={onPresetFilterChange}
        />

        <Tooltip title={t('catalog.showInactive')}>
          <div className="req-catalog__toggle">
            <Switch checked={showInactive} onChange={onShowInactiveChange} size="small" />
            <span className="req-catalog__toggle-label">{t('catalog.inactive')}</span>
          </div>
        </Tooltip>
      </div>
    </div>
  );
}
