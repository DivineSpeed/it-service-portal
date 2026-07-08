import { useMemo } from 'react';
import { DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import { formatDate } from '../../../../utils/format';

export function useAssignmentRulesColumns({ run, refreshRules, onDelete }) {
  const { t } = useTranslation('requests');

  return useMemo(() => [
    {
      title: t('rules.columns.route'),
      key: 'route',
      width: '28%',
      render: (_, r) => (
        <div className="adt__user-info">
          <span className="adt__mono">{r.subsidiary}</span>
          <span className="adt__user-email">{r.site}</span>
        </div>
      ),
    },
    {
      title: t('queue.assignee'),
      key: 'assignee',
      width: '42%',
      ellipsis: true,
      render: (_, r) => (
        <div className="adt__user-info">
          <span className="adt__user-name">{r.assignee?.fullName ?? '—'}</span>
          {r.assignee?.jobTitle && (
            <span className="adt__user-email">{r.assignee.jobTitle}</span>
          )}
        </div>
      ),
    },
    {
      title: t('rules.columns.updatedAt'),
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: '18%',
      render: (v) => (v
        ? <span className="adt__date">{formatDate(v)}</span>
        : <span className="adt__never">—</span>),
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 100,
      render: (_, rule) => (
        <div className="adt__actions">
          <ConfirmAction
            tooltip={t('rules.deleteRule')}
            confirm={t('rules.confirmDelete', {
              subsidiary: rule.subsidiary,
              site: rule.site,
            })}
            onConfirm={() => run(() => onDelete(rule.id), {
              successMsg: t('queue.ruleDeleted'),
              onSuccess: refreshRules,
            })}
          >
            <button type="button" className="adt__icon-btn adt__icon-btn--danger">
              <DeleteOutlined />
            </button>
          </ConfirmAction>
        </div>
      ),
    },
  ], [t, run, refreshRules, onDelete]);
}
