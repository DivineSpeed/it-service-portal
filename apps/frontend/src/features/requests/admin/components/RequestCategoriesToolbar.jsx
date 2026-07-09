import { Button, Input, Switch, Tooltip } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

export default function RequestCategoriesToolbar({
  search,
  onSearchChange,
  showInactive,
  onShowInactiveChange,
  onAdd,
  addDisabled,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="admin-dashboard__toolbar">
      <Input
        prefix={<SearchOutlined className="adt__search-icon" />}
        placeholder={t('catalog.searchCategories')}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        allowClear
        className="admin-dashboard__search"
      />

      <div className="admin-dashboard__filters">
        <Tooltip title={t('catalog.showInactive')}>
          <div className="req-catalog__toggle">
            <Switch checked={showInactive} onChange={onShowInactiveChange} size="small" />
            <span className="req-catalog__toggle-label">{t('catalog.inactive')}</span>
          </div>
        </Tooltip>

        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd} disabled={addDisabled}>
          {t('catalog.addCategory')}
        </Button>
      </div>
    </div>
  );
}
