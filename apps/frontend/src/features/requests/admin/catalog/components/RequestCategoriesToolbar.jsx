import { Button, Switch, Tooltip } from 'antd';
import { PlusOutlined, ApartmentOutlined, FileImageOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import ToolbarSearchInput from '../../../../../components/ToolbarSearchInput/ToolbarSearchInput';
import { ROUTES } from '../../../../../constants/routes';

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
      <ToolbarSearchInput placeholder={t('catalog.searchCategories')} value={search} onChange={onSearchChange} />

      <div className="admin-dashboard__filters">
        <Tooltip title={t('catalog.showInactive')}>
          <div className="req-catalog__toggle">
            <Switch checked={showInactive} onChange={onShowInactiveChange} size="small" />
            <span className="req-catalog__toggle-label">{t('catalog.inactive')}</span>
          </div>
        </Tooltip>

        <Link to={ROUTES.admin.requestCatalog.rootTemplate}>
          <Button icon={<FileImageOutlined />}>{t('catalog.editLetterhead')}</Button>
        </Link>

        <Link to={ROUTES.admin.requestCatalog.approvalPresets}>
          <Button icon={<ApartmentOutlined />}>{t('catalog.viewApprovalPresets')}</Button>
        </Link>

        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd} disabled={addDisabled}>
          {t('catalog.addCategory')}
        </Button>
      </div>
    </div>
  );
}
