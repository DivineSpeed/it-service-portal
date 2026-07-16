import { Card, Tooltip } from 'antd';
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
  const manageable = Boolean(onEdit || onDeactivate || onReactivate);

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
          extra={manageable && (
            <div className="req-catalog__card-actions" onClick={(e) => e.stopPropagation()} role="presentation">
              <Tooltip title={t('catalog.editCategory')}>
                <button type="button" className="adt__icon-btn" onClick={() => onEdit(cat)}>
                  <EditOutlined />
                </button>
              </Tooltip>
              {cat.isActive ? (
                <Tooltip title={t('catalog.deactivate')}>
                  <button type="button" className="req-catalog__deactivate-btn" onClick={() => onDeactivate(cat)}>
                    <StopOutlined />
                  </button>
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
          {manageable ? (
            <div className="req-catalog__card-meta">
              <div className="req-catalog__meta-row">
                <span className="req-catalog__meta-label">{t('catalog.slug')}</span>
                <span className="req-catalog__meta-value">{cat.slug}</span>
              </div>
              <div className="req-catalog__meta-row">
                <span className="req-catalog__meta-label">{t('catalog.types')}</span>
                <span className="req-catalog__meta-value">{cat._count?.requestTypes ?? cat.requestTypes?.length ?? 0}</span>
              </div>
            </div>
          ) : (
            // Slug/type-count is admin-management info (and the count includes
            // inactive types, which would be confusing here) — this is the
            // request-picker context, so show the category's own description
            // instead of numbers an employee has no use for.
            cat.description ? (
              <p className="req-catalog__description">{cat.description}</p>
            ) : (
              <p className="req-catalog__description req-catalog__description--empty">
                {t('catalog.noDescription')}
              </p>
            )
          )}
        </Card>
      ))}
    </div>
  );
}
