import { formatDateTime } from '../../../../utils/format';
import './RequestApprovalTimeline.css';

const DOT_CLASS = {
  SUBMITTED:  'rdd__step-dot--submitted',
  PENDING:    'rdd__step-dot--pending',
  WAITING:    'rdd__step-dot--waiting',
  APPROVED:   'rdd__step-dot--approved',
  REJECTED:   'rdd__step-dot--rejected',
  SKIPPED:    'rdd__step-dot--skipped',
  ASSIGNED:   'rdd__step-dot--approved',
  STARTED:    'rdd__step-dot--started',
  COMPLETED:  'rdd__step-dot--completed',
};

const STATUS_LABEL_KEY = {
  PENDING:  'timeline.statusPending',
  WAITING:  'timeline.statusWaiting',
  APPROVED: 'timeline.statusApproved',
  REJECTED: 'timeline.statusRejected',
  SKIPPED:  'timeline.statusSkipped',
};

function buildFulfillmentEvents(request, t) {
  const events = [];
  const { assignee, assignedAt, startedAt, completedAt } = request;

  if (assignee && assignedAt) {
    events.push({
      key:      'assigned',
      title:    t('timeline.assignedTo', { name: assignee.fullName }),
      status:   'ASSIGNED',
      timestamp: assignedAt,
    });
  }

  if (startedAt) {
    events.push({
      key:       'started',
      title:     t('timeline.processingStarted'),
      status:    'STARTED',
      timestamp: startedAt,
    });
  }

  if (completedAt) {
    events.push({
      key:       'completed',
      title:     t('timeline.completed'),
      status:    'COMPLETED',
      timestamp: completedAt,
    });
  }

  return events;
}

function TimelineStep({ dotClass, title, statusLabel, statusClass, approver, timestamp, comment }) {
  return (
    <div className="rdd__step">
      <span className={`rdd__step-dot ${dotClass}`} aria-hidden />
      <div className="rdd__step-body">
        <div className="rdd__step-header">
          <span className="rdd__step-title">{title}</span>
          {statusLabel && (
            <span className={`rdd__step-status ${statusClass}`}>{statusLabel}</span>
          )}
        </div>
        {approver && <span className="rdd__step-approver">{approver}</span>}
        {timestamp && <span className="rdd__step-time">{formatDateTime(timestamp)}</span>}
        {comment && <span className="rdd__step-comment">{comment}</span>}
      </div>
    </div>
  );
}

export default function RequestApprovalTimeline({ request, t }) {
  const steps = request?.approvalSteps ?? [];
  const submittedAt = request?.submittedAt;
  const status = request?.status;
  const fulfillmentEvents = buildFulfillmentEvents(request, t);

  const hasContent = submittedAt || steps.length > 0 || fulfillmentEvents.length > 0
    || status === 'DRAFT';

  if (!hasContent) return null;

  return (
    <div className="rdd__section rdd__section--timeline">
      <h3 className="rdd__section-title">{t('detail.timeline')}</h3>
      <div className="rdd__timeline">
        {submittedAt && (
          <TimelineStep
            dotClass="rdd__step-dot--submitted"
            title={t('timeline.submitted')}
            statusLabel={t('timeline.statusSubmitted')}
            statusClass="rdd__step-status--submitted"
            timestamp={submittedAt}
          />
        )}

        {steps.map((step) => (
          <TimelineStep
            key={step.id ?? `${step.order}-${step.stepType}`}
            dotClass={`rdd__step-dot ${DOT_CLASS[step.status] ?? ''}`}
            title={t(`stepTypes.${step.stepType}`, { defaultValue: step.stepType })}
            statusLabel={t(STATUS_LABEL_KEY[step.status] ?? 'timeline.statusPending', step.status)}
            statusClass={`rdd__step-status--${step.status.toLowerCase()}`}
            approver={step.approver?.fullName}
            timestamp={step.decidedAt}
            comment={step.comment}
          />
        ))}

        {fulfillmentEvents.map((event) => (
          <TimelineStep
            key={event.key}
            dotClass={`rdd__step-dot ${DOT_CLASS[event.status] ?? ''}`}
            title={event.title}
            timestamp={event.timestamp}
          />
        ))}

        {!submittedAt && status === 'DRAFT' && (
          <TimelineStep
            dotClass="rdd__step-dot--waiting"
            title={t('timeline.draft')}
          />
        )}
      </div>
    </div>
  );
}
