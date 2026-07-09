import { Button, Card, Tooltip } from 'antd';
import { EditOutlined, StopOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

export default function RequestCategoryCards({
  categories,
  loading,
  onNavigate,
  onEdit,
  onDeactivate,
  onReactivate,
}) {
  const { t } = useTranslation('requests');

  return (
    <div className="req-catalog__cards">
      {categories.map((cat) => (
        <Card
          key={cat.id}
          className={`req-catalog__card${cat.isActive ? '' : ' req-catalog__card--inactive'}`}
          title={(
            <div className="req-catalog__card-title">
              <span>{cat.name}</span>
              {!cat.isActive && <span className="req-catalog__inactive-pill">({t('catalog.inactive')})</span>}
            </div>
          )}
          extra={(
            <div className="req-catalog__card-actions" onClick={(e) => e.stopPropagation()} role="presentation">
              <Tooltip title={t('catalog.editCategory')}>
                <button type="button" className="adt__icon-btn" onClick={() => onEdit(cat)}>
                  <EditOutlined />
                </button>
              </Tooltip>
              {cat.isActive ? (
                <Tooltip title={t('catalog.deactivate')}>
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<StopOutlined />}
                    onClick={() => onDeactivate(cat)}
                  />
                </Tooltip>
              ) : (
                <Tooltip title={t('catalog.reactivate')}>
                  <button type="button" className="adt__icon-btn" onClick={() => onReactivate(cat)}>
                    <CheckCircleOutlined />
                  </button>
                </Tooltip>
              )}
            </div>
          )}
          onClick={() => onNavigate(cat.id)}
          hoverable
          loading={loading}
        >
          <div className="req-catalog__card-meta">
            <div className="req-catalog__meta-row">
              <span className="req-catalog__meta-label">{t('catalog.slug')}</span>
              <span className="req-catalog__meta-value">{cat.slug}</span>
            </div>
            <div className="req-catalog__meta-row">
              <span className="req-catalog__meta-label">{t('catalog.types')}</span>
              <span className="req-catalog__meta-value">{cat._count?.requestTypes ?? 0}</span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
