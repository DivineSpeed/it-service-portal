import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';

export default function RequestDrawerHeader({ request, t }) {
  const category = request.requestType?.category?.name;

  return (
    <div className="rdd__header">
      {category && <span className="rdd__category">{category}</span>}
      <h2 className="rdd__title">{request.title}</h2>
      <div className="rdd__header-meta">
        <RequestStatusBadge status={request.status} />
        <span className="adt__date">{request.requestType?.name}</span>
      </div>
    </div>
  );
}
