import { formatDateTime } from '../../../../utils/format';
import { REQUEST_STATUS } from '../../../../constants/requests/requestStatus';
import './RequestApprovalTimeline.css';

const DOT_CLASS = {
  SUBMITTED:  'rdd__step-dot--submitted',
  PENDING:    'rdd__step-dot--pending',
  WAITING:    'rdd__step-dot--waiting',
  APPROVED:   'rdd__step-dot--approved',
  // A REJECTED step always ends the request (processRejection terminates
  // the chain immediately) — so unlike every other in-progress status here,
  // it's always the timeline's final entry and gets the same fully-filled
  // treatment as the COMPLETED dot, just red instead of green.
  REJECTED:   'rdd__step-dot--rejected-final',
  SKIPPED:    'rdd__step-dot--skipped',
  ASSIGNED:   'rdd__step-dot--assigned',
  STARTED:    'rdd__step-dot--started',
  COMPLETED:  'rdd__step-dot--completed',
  // A completion the admin marked as failed reads as a distinct terminal
  // state — same fully-filled-dot treatment as COMPLETED/REJECTED, red
  // instead of green, so it's visible without reading the comment text.
  COMPLETED_FAILED: 'rdd__step-dot--rejected-final',
  RESET:      'rdd__step-dot--reset',
};

const STATUS_LABEL_KEY = {
  PENDING:  'timeline.statusPending',
  WAITING:  'timeline.statusWaiting',
  APPROVED: 'timeline.statusApproved',
  REJECTED: 'timeline.statusRejected',
  SKIPPED:  'timeline.statusSkipped',
};

/** One entry per assignment/reassignment/unassignment — real history via
 * `assignmentEvents`, not just the current `assignee`/`assignedAt` pair
 * (which a reassignment would otherwise silently overwrite, erasing the
 * original assignment from view). Falls back to the old single-entry
 * behavior for requests that predate this history (no recorded events). */
function buildAssignmentEntries(request, t) {
  const events = request.assignmentEvents ?? [];

  if (events.length === 0) {
    if (request.assignee && request.assignedAt) {
      return [{
        key:       'assigned',
        title:     t('timeline.assignedTo', { name: request.assignee.fullName }),
        dotClass:  DOT_CLASS.ASSIGNED,
        timestamp: request.assignedAt,
      }];
    }
    return [];
  }

  return events.map((event, i) => ({
    key:      `assignment-${event.id}`,
    // A second-or-later hand-off reads as distinct from the original
    // assignment purely from the title, no need to parse order/timestamps.
    title:    event.assignee
      ? t(event.order > 1 ? 'timeline.reassignedTo' : 'timeline.assignedTo', { name: event.assignee.fullName })
      : t('timeline.unassigned'),
    dotClass: event.assignee ? DOT_CLASS.ASSIGNED : DOT_CLASS.SKIPPED,
    // reason === 'ROLE_CHANGE': assignedBy is still the admin who performed
    // the role change, but they didn't consciously act on *this* request —
    // say so, instead of reading like a deliberate per-request dispatcher
    // action (same distinction the RESET progress event already draws).
    // Names the person who actually lost the assignment (the immediately
    // preceding event's assignee, not a generic placeholder) — correct even
    // across repeated assign/downgrade cycles, since each unassign event
    // only ever looks one step back at whoever it's actually displacing.
    approver: event.reason === 'ROLE_CHANGE'
      ? t('timeline.unassignedDueToRoleChange', {
        adminName:  event.assignedBy?.fullName,
        personName: events[i - 1]?.assignee?.fullName,
      })
      : (event.assignedBy
        ? t('timeline.assignedBy', { name: event.assignedBy.fullName })
        : t('timeline.autoAssigned')),
    timestamp: event.assignedAt,
  }));
}

/** One entry per STARTED/COMPLETED/RESET transition — real history via
 * `progressEvents`, not just the current `status`/`startedAt`/`completedAt`
 * (which a mid-fulfillment reassignment resets, otherwise silently erasing
 * that someone already started the work). Falls back to the old bare-
 * timestamp behavior for requests that predate this history (no recorded
 * events) — same spirit as buildAssignmentEntries' own fallback. */
function buildProgressEntries(request, t) {
  const events = request.progressEvents ?? [];

  if (events.length === 0) {
    const entries = [];
    if (request.startedAt) {
      entries.push({
        key:       'started',
        title:     t('timeline.processingStarted'),
        dotClass:  DOT_CLASS.STARTED,
        timestamp: request.startedAt,
      });
    }
    if (request.completedAt) {
      entries.push({
        key:       'completed',
        title:     t('timeline.completed'),
        dotClass:  DOT_CLASS.COMPLETED,
        timestamp: request.completedAt,
      });
    }
    return entries;
  }

  return events.map((event) => {
    const name = event.actor?.fullName;
    if (event.type === 'STARTED') {
      return {
        key:       `progress-${event.id}`,
        title:     t('timeline.processingStarted'),
        dotClass:  DOT_CLASS.STARTED,
        approver:  t('timeline.startedBy', { name }),
        timestamp: event.occurredAt,
      };
    }
    if (event.type === 'COMPLETED') {
      const failed = event.outcome === 'FAILED';
      return {
        key:       `progress-${event.id}`,
        title:     failed ? t('timeline.completedFailed') : t('timeline.completed'),
        dotClass:  failed ? DOT_CLASS.COMPLETED_FAILED : DOT_CLASS.COMPLETED,
        approver:  t('timeline.completedBy', { name }),
        timestamp: event.occurredAt,
        comment:   event.comment,
      };
    }
    // RESET — a mid-fulfillment reassignment interrupted the work in progress.
    return {
      key:       `progress-${event.id}`,
      title:     t('timeline.progressReset'),
      dotClass:  DOT_CLASS.RESET,
      approver:  t('timeline.resetBy', { name }),
      timestamp: event.occurredAt,
    };
  });
}

function buildFulfillmentEntries(request, t) {
  return [...buildAssignmentEntries(request, t), ...buildProgressEntries(request, t)];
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

    // Zero-step requests (NONE preset — no approval chain at all) went
    // straight to APPROVED at submission with no ApprovalStep ever created,
    // so without this the timeline would just be "Submitted" and nothing
    // explaining why the status is already APPROVED.
    if (steps.length === 0) {
      dated.push({
        key:         'auto-approved',
        dotClass:    DOT_CLASS.APPROVED,
        title:       t('timeline.autoApproved'),
        statusLabel: t('timeline.statusApproved'),
        statusClass: 'rdd__step-status--approved',
        comment:     t('timeline.autoApprovedComment'),
        timestamp:   request.submittedAt,
      });
    }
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

  const hasContent = entries.length > 0 || status === REQUEST_STATUS.DRAFT;

  if (!hasContent) return null;

  return (
    <div className="rdd__section rdd__section--timeline">
      <h3 className="rdd__section-title">{t('detail.timeline')}</h3>
      <div className="rdd__timeline">
        {entries.map(({ key, ...entry }) => (
          <TimelineStep key={key} {...entry} />
        ))}

        {entries.length === 0 && status === REQUEST_STATUS.DRAFT && (
          <TimelineStep
            dotClass="rdd__step-dot--waiting"
            title={t('timeline.draft')}
          />
        )}
      </div>
    </div>
  );
}
