import { useMemo } from 'react';
import { Tooltip } from 'antd';
import {
  EyeOutlined,
  UserSwitchOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import { formatDate, formatAge } from '../../../../utils/format';
import { formatCategoryTitle } from '../utils/requestQueueUtils';

export function useRequestsQueueColumns({
  isDispatcher,
  currentUserId,
  run,
  refreshRequests,
  onView,
  onAssign,
  onStart,
  onComplete,
}) {
  const { t } = useTranslation('requests');

  return useMemo(() => {
    const cols = [
      {
        title: t('queue.categoryTitle'),
        key: 'categoryTitle',
        width: 260,
        ellipsis: true,
        render: (_, r) => {
          const label = formatCategoryTitle(r);
          return (
            <Tooltip title={label}>
              <span className="adt__user-name">{label}</span>
            </Tooltip>
          );
        },
      },
      {
        title: t('queue.requester'),
        key: 'requester',
        width: 165,
        ellipsis: true,
        render: (_, r) => {
          const name = r.requester?.fullName ?? '—';
          const routing = r.requester?.subsidiary && r.requester?.site
            ? `${r.requester.subsidiary} / ${r.requester.site}`
            : null;
          return (
            <Tooltip title={routing ? `${name} · ${routing}` : name}>
              <div className="adt__user-info">
                <span className="adt__user-name">{name}</span>
                {routing && <span className="adt__user-email">{routing}</span>}
              </div>
            </Tooltip>
          );
        },
      },
      {
        title: t('queue.age'),
        key: 'age',
        width: 88,
        render: (_, r) => {
          if (!r.submittedAt) return <span className="adt__never">—</span>;
          const age = formatAge(r.submittedAt);
          const submitted = formatDate(r.submittedAt);
          return (
            <Tooltip title={t('queue.submittedTooltip', { date: submitted })}>
              <span className="adt__muted">{age}</span>
            </Tooltip>
          );
        },
      },
    ];

    if (!isDispatcher) {
      cols.push({
        title: t('queue.currentStep'),
        key: 'currentStep',
        width: 155,
        ellipsis: true,
        render: (_, r) => {
          const pending = (r.approvalSteps ?? []).find((s) => s.status === 'PENDING');
          if (!pending) return <span className="adt__never">—</span>;
          const stepLabel = t(`stepTypes.${pending.stepType}`, { defaultValue: pending.stepType });
          const approver = pending.approver?.fullName;
          const tip = approver ? `${stepLabel} · ${approver}` : stepLabel;
          return (
            <Tooltip title={tip}>
              <div className="adt__user-info">
                <span className="adt__date">{stepLabel}</span>
                {approver && <span className="adt__user-email">{approver}</span>}
              </div>
            </Tooltip>
          );
        },
      });
    }

    if (isDispatcher) {
      cols.push({
        title: t('queue.assignee'),
        key: 'assignee',
        width: 135,
        ellipsis: true,
        render: (_, r) => (
          r.assignee?.fullName
            ? (
              <Tooltip title={r.assignee.fullName}>
                <span className="adt__date">{r.assignee.fullName}</span>
              </Tooltip>
            )
            : <RequestStatusBadge status="UNASSIGNED" label={t('queue.unassigned')} />
        ),
      });
    }

    cols.push({
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 118,
      render: (status) => <RequestStatusBadge status={status} />,
    });

    cols.push({
      title: t('columns.actions'),
      key: 'actions',
      width: 108,
      render: (_, record) => {
        const isAssignee = record.assignee?.id === currentUserId;
        const canStart = !isDispatcher && record.status === 'APPROVED' && isAssignee;
        const canComplete = !isDispatcher && record.status === 'IN_PROGRESS' && isAssignee;
        const canReassign = record.status !== 'COMPLETED' && record.status !== 'REJECTED';

        return (
          <div className="adt__actions">
            <ConfirmAction tooltip={t('actions.view')}>
              <button type="button" className="adt__icon-btn" onClick={() => onView(record)}>
                <EyeOutlined />
              </button>
            </ConfirmAction>

            {isDispatcher && canReassign && (
              <ConfirmAction tooltip={record.assignee?.id ? t('queue.reassign') : t('queue.assign')}>
                <button type="button" className="adt__icon-btn" onClick={() => onAssign(record)}>
                  <UserSwitchOutlined />
                </button>
              </ConfirmAction>
            )}

            {canStart && (
              <ConfirmAction
                tooltip={t('queue.start')}
                confirm={t('queue.confirmStart', { title: record.title })}
                onConfirm={() => run(() => onStart(record.id), {
                  successMsg: t('queue.started'),
                  onSuccess: refreshRequests,
                })}
              >
                <button type="button" className="adt__icon-btn">
                  <PlayCircleOutlined />
                </button>
              </ConfirmAction>
            )}

            {canComplete && (
              <ConfirmAction
                tooltip={t('queue.complete')}
                confirm={t('queue.confirmComplete', { title: record.title })}
                onConfirm={() => run(() => onComplete(record.id), {
                  successMsg: t('queue.completed'),
                  onSuccess: refreshRequests,
                })}
              >
                <button type="button" className="adt__icon-btn">
                  <CheckCircleOutlined />
                </button>
              </ConfirmAction>
            )}
          </div>
        );
      },
    });

    return cols;
  }, [
    t, isDispatcher, currentUserId, run, refreshRequests,
    onView, onAssign, onStart, onComplete,
  ]);
}
