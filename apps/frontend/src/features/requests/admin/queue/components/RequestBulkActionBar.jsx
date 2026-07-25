import { memo } from 'react';
import { Popconfirm, Tooltip } from 'antd';
import {
  CloseOutlined,
  UserSwitchOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import './RequestBulkActionBar.css';

function RequestBulkActionBar({
  count,
  eligible,
  isDispatcher,
  onClear,
  onAssignOpen,
  onBulkStart,
  onBulkComplete,
}) {
  const { t } = useTranslation('requests');

  if (!count) return null;

  return (
    <div className="req-bulk-bar-wrap">
      <div className="req-bulk-bar" role="toolbar" aria-label={t('bulk.ariaToolbar')}>
        <span className="req-bulk-bar__count">
          {t('bulk.selected', { count })}
        </span>

        <div className="req-bulk-bar__actions">
          {isDispatcher && (
            <Tooltip title={t('bulk.assign')} placement="top">
              <button
                type="button"
                className="req-bulk-bar__btn req-bulk-bar__btn--primary"
                disabled={!eligible.assign}
                onClick={onAssignOpen}
              >
                <UserSwitchOutlined />
                {t('bulk.assign')} ({eligible.assign})
              </button>
            </Tooltip>
          )}

          {!isDispatcher && (
            <>
              <Popconfirm
                title={t('bulk.confirmStart', { count: eligible.start })}
                onConfirm={onBulkStart}
                okText={t('bulk.confirmYes')}
                cancelText={t('bulk.confirmCancel')}
                disabled={!eligible.start}
              >
                <button
                  type="button"
                  className="req-bulk-bar__btn"
                  disabled={!eligible.start}
                >
                  <PlayCircleOutlined />
                  {t('queue.start')} ({eligible.start})
                </button>
              </Popconfirm>

              <Popconfirm
                title={t('bulk.confirmComplete', { count: eligible.complete })}
                onConfirm={onBulkComplete}
                okText={t('bulk.confirmYes')}
                cancelText={t('bulk.confirmCancel')}
                okButtonProps={{ danger: true }}
                disabled={!eligible.complete}
              >
                <button
                  type="button"
                  className="req-bulk-bar__btn req-bulk-bar__btn--success"
                  disabled={!eligible.complete}
                >
                  <CheckCircleOutlined />
                  {t('queue.complete')} ({eligible.complete})
                </button>
              </Popconfirm>
            </>
          )}
        </div>

        <button
          type="button"
          className="req-bulk-bar__clear"
          onClick={onClear}
          title={t('bulk.clearSelection')}
        >
          <CloseOutlined />
        </button>
      </div>
    </div>
  );
}

export default memo(RequestBulkActionBar);
