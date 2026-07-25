import { Select, Switch, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import ToolbarSearchInput from '../../../../../components/ToolbarSearchInput/ToolbarSearchInput';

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
      <ToolbarSearchInput placeholder={t('catalog.searchTypes')} value={search} onChange={onSearchChange} />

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
