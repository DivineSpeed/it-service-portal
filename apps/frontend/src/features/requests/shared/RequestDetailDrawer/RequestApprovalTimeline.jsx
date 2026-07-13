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

function buildFulfillmentEntries(request, t) {
  const entries = [];
  const { assignee, assignedAt, startedAt, completedAt } = request;

  if (assignee && assignedAt) {
    entries.push({
      key:      'assigned',
      title:    t('timeline.assignedTo', { name: assignee.fullName }),
      dotClass: DOT_CLASS.ASSIGNED,
      timestamp: assignedAt,
    });
  }

  if (startedAt) {
    entries.push({
      key:       'started',
      title:     t('timeline.processingStarted'),
      dotClass:  DOT_CLASS.STARTED,
      timestamp: startedAt,
    });
  }

  if (completedAt) {
    entries.push({
      key:       'completed',
      title:     t('timeline.completed'),
      dotClass:  DOT_CLASS.COMPLETED,
      timestamp: completedAt,
    });
  }

  return entries;
}

/** Approval steps that haven't actually happened yet (no `decidedAt`) have
 * no real chronological position — they stay in their configured `order`
 * at the end, after every dated entry, instead of being sorted (a request
 * can't reach the assign/start/complete fulfillment phase while any step is
 * still pending, so there's never a real ordering conflict between the two
 * groups). */
function buildTimelineEntries(request, t) {
  const steps = request?.approvalSteps ?? [];
  const dated = [];
  const pending = [];

  if (request?.submittedAt) {
    dated.push({
      key:         'submitted',
      dotClass:    'rdd__step-dot--submitted',
      title:       t('timeline.submitted'),
      statusLabel: t('timeline.statusSubmitted'),
      statusClass: 'rdd__step-status--submitted',
      timestamp:   request.submittedAt,
    });
  }

  for (const step of steps) {
    const entry = {
      key:         step.id ?? `${step.order}-${step.stepType}`,
      dotClass:    DOT_CLASS[step.status] ?? '',
      title:       t(`stepTypes.${step.stepType}`, { defaultValue: step.stepType }),
      statusLabel: t(STATUS_LABEL_KEY[step.status] ?? 'timeline.statusPending', step.status),
      statusClass: `rdd__step-status--${step.status.toLowerCase()}`,
      approver:    step.approver?.fullName,
      timestamp:   step.decidedAt,
      comment:     step.comment,
    };
    (step.decidedAt ? dated : pending).push(entry);
  }

  dated.push(...buildFulfillmentEntries(request, t));
  dated.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  return [...dated, ...pending];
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
  const status = request?.status;
  const entries = buildTimelineEntries(request, t);

  const hasContent = entries.length > 0 || status === 'DRAFT';

  if (!hasContent) return null;

  return (
    <div className="rdd__section rdd__section--timeline">
      <h3 className="rdd__section-title">{t('detail.timeline')}</h3>
      <div className="rdd__timeline">
        {entries.map((entry) => (
          <TimelineStep key={entry.key} {...entry} />
        ))}

        {entries.length === 0 && status === 'DRAFT' && (
          <TimelineStep
            dotClass="rdd__step-dot--waiting"
            title={t('timeline.draft')}
          />
        )}
      </div>
    </div>
  );
}
