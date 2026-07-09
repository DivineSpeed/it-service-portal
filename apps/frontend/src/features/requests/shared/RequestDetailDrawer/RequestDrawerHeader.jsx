import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import './RequestDrawerHeader.css';

export default function RequestDrawerHeader({ request, t }) {
  const category = request.requestType?.category?.name;
  const categoryInactive = request.requestType?.category && request.requestType.category.isActive === false;
  const typeInactive = request.requestType && request.requestType.isActive === false;

  return (
    <div className="rdd__header">
      {category && (
        <span className="rdd__category">
          {category}{categoryInactive ? ` (${t('catalog.inactive')})` : ''}
        </span>
      )}
      <h2 className="rdd__title">{request.title}</h2>
      <div className="rdd__header-meta">
        <RequestStatusBadge status={request.status} />
        <span className="adt__date">
          {request.requestType?.name}{typeInactive ? ` (${t('catalog.inactive')})` : ''}
        </span>
      </div>
    </div>
  );
}
