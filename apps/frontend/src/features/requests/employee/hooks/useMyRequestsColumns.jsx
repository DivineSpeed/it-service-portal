import { useMemo } from 'react';
import { Tooltip } from 'antd';
import { EyeOutlined, SendOutlined } from '@ant-design/icons';
import RequestStatusBadge from '../../../../components/RequestStatusBadge/RequestStatusBadge';
import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import { REQUEST_STATUS } from '../../../../constants/requests/requestStatus';
import { APPROVAL_STEP_STATUS } from '../../../../constants/requests/approvalStepStatus';
import { formatCategoryTitle } from '../../admin/queue/utils/requestQueueUtils';
import { formatDate, formatAge } from '../../../../utils/format';

/**
 * Column definitions for MyRequestsPage's table (own requests — employee,
 * manager, and admin-as-requester all share this page).
 */
export function useMyRequestsColumns({ t, canSubmit, onView, onSubmit }) {
  return useMemo(() => [
    {
      title: t('columns.title'),
      key: 'title',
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
      title: t('columns.currentStep'),
      key: 'currentStep',
      width: 200,
      ellipsis: true,
      render: (_, r) => {
        const pending = (r.approvalSteps ?? []).find((s) => s.status === APPROVAL_STEP_STATUS.PENDING);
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
    },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status) => <RequestStatusBadge status={status} />,
    },
    {
      title: t('columns.submittedAt'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      width: 130,
      render: (v) => {
        if (!v) return <span className="adt__never">—</span>;
        return (
          <Tooltip title={t('queue.submittedTooltip', { date: formatDate(v) })}>
            <span className="adt__date">{formatAge(v)}</span>
          </Tooltip>
        );
      },
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 96,
      render: (_, record) => (
        <div className="adt__actions">
          <ConfirmAction tooltip={t('actions.view')}>
            <button type="button" className="adt__icon-btn" onClick={() => onView(record)}>
              <EyeOutlined />
            </button>
          </ConfirmAction>

          {record.status === REQUEST_STATUS.DRAFT && canSubmit && (
            <Tooltip title={t('actions.submit')}>
              <button type="button" className="adt__icon-btn" onClick={() => onSubmit(record)}>
                <SendOutlined />
              </button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ], [t, canSubmit, onView, onSubmit]);
}
