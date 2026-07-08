/**
 * BulkActionBar — sliding toolbar that appears when rows are selected.
 *
 * Receives:
 *   count          — number of selected (non-self) users
 *   selectedIds    — IDs eligible for bulk ops (excludes self)
 *   onClear        — clears selection
 *   onBulkAction   — (type: string, extra?: any) => void
 */

import { useState } from 'react';
import { Select, Popconfirm, Tooltip, Modal } from 'antd';
import {
  CloseOutlined,
  CheckCircleOutlined,
  StopOutlined,
  SwapOutlined,
  LogoutOutlined,
  DeleteOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { BULK_ACTION } from '../../../../constants/bulkActions';
import { useRoleOptions } from '../../../../hooks/useRoleOptions';
import { useManagers } from '../../../../hooks/useManagers';
import './BulkActionBar.css';

export default function BulkActionBar({ count, selectedIds, onClear, onBulkAction }) {
  const { t } = useTranslation('users');
  const roleOptions = useRoleOptions();

  const [roleValue,         setRoleValue]         = useState(null);
  const [rolePickerOpen,    setRolePickerOpen]    = useState(false);
  const [managerModalOpen,  setManagerModalOpen]  = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState(null);

  const { managers, options: managerOptions, loading: loadingManagers } =
    useManagers({ enabled: managerModalOpen });

  const selectedManagerName = managers.find((m) => m.id === selectedManagerId)?.fullName ?? '';

  const eligibleManagerCount = selectedManagerId
    ? selectedIds.filter((id) => id !== selectedManagerId).length
    : 0;

  if (!count) return null;

  function handleRoleApply() {
    if (!roleValue) return;
    onBulkAction(BULK_ACTION.ROLE, { role: roleValue });
    setRoleValue(null);
    setRolePickerOpen(false);
  }

  function openManagerModal() {
    setSelectedManagerId(null);
    setManagerModalOpen(true);
  }

  function closeManagerModal() {
    setManagerModalOpen(false);
    setSelectedManagerId(null);
  }

  function handleManagerConfirm() {
    if (!selectedManagerId || !eligibleManagerCount) return;
    onBulkAction(BULK_ACTION.MANAGER, { managerId: selectedManagerId });
    closeManagerModal();
  }

  return (
    <>
      <div className="bulk-bar-wrap">
        <div className="bulk-bar" role="toolbar" aria-label={t('bulk.ariaToolbar')}>
        <span className="bulk-bar__count">
          {t('bulkSelected', { count })}
        </span>

        <div className="bulk-bar__actions">

          <Popconfirm
            title={t('bulk.confirmActivate', { count })}
            onConfirm={() => onBulkAction(BULK_ACTION.ACTIVATE)}
            okText={t('confirm.yes')}
            cancelText={t('confirm.cancel')}
            placement="bottom"
          >
            <Tooltip title={t('bulk.activate')} placement="bottom">
              <button className="bulk-bar__btn bulk-bar__btn--success">
                <CheckCircleOutlined /> {t('bulk.activate')}
              </button>
            </Tooltip>
          </Popconfirm>

          <Popconfirm
            title={t('bulk.confirmDeactivate', { count })}
            onConfirm={() => onBulkAction(BULK_ACTION.DEACTIVATE)}
            okText={t('confirm.yes')}
            cancelText={t('confirm.cancel')}
            placement="bottom"
          >
            <Tooltip title={t('bulk.deactivate')} placement="bottom">
              <button className="bulk-bar__btn">
                <StopOutlined /> {t('bulk.deactivate')}
              </button>
            </Tooltip>
          </Popconfirm>

          <div className="bulk-bar__role-wrap">
            {rolePickerOpen ? (
              <>
                <Select
                  autoFocus
                  size="small"
                  value={roleValue}
                  onChange={setRoleValue}
                  placeholder={t('bulk.selectRole')}
                  style={{ width: 160 }}
                options={roleOptions}
                />
                <button
                  className="bulk-bar__btn bulk-bar__btn--primary"
                  onClick={handleRoleApply}
                  disabled={!roleValue}
                >
                  {t('bulk.apply')}
                </button>
                <button
                  className="bulk-bar__btn"
                  onClick={() => { setRolePickerOpen(false); setRoleValue(null); }}
                >
                  <CloseOutlined />
                </button>
              </>
            ) : (
              <button className="bulk-bar__btn" onClick={() => setRolePickerOpen(true)}>
                <SwapOutlined /> {t('bulk.changeRole')}
              </button>
            )}
          </div>

          <Tooltip title={t('bulk.assignManager')} placement="bottom">
            <button className="bulk-bar__btn" onClick={openManagerModal}>
              <UserAddOutlined /> {t('bulk.assignManager')}
            </button>
          </Tooltip>

          <Popconfirm
            title={t('bulk.confirmLogout', { count })}
            onConfirm={() => onBulkAction(BULK_ACTION.LOGOUT)}
            okText={t('confirm.yes')}
            cancelText={t('confirm.cancel')}
            placement="bottom"
          >
            <button className="bulk-bar__btn">
              <LogoutOutlined /> {t('bulk.logout')}
            </button>
          </Popconfirm>

          <Popconfirm
            title={t('bulk.confirmDelete', { count })}
            onConfirm={() => onBulkAction(BULK_ACTION.DELETE)}
            okText={t('confirm.yes')}
            cancelText={t('confirm.cancel')}
            okButtonProps={{ danger: true }}
            placement="bottom"
          >
            <button className="bulk-bar__btn bulk-bar__btn--danger">
              <DeleteOutlined /> {t('bulk.delete')}
            </button>
          </Popconfirm>
        </div>

        <button className="bulk-bar__clear" onClick={onClear} title={t('bulk.clearSelection')}>
          <CloseOutlined />
        </button>
        </div>
      </div>

      <Modal
        title={t('bulk.assignManagerTitle', { count })}
        open={managerModalOpen}
        onCancel={closeManagerModal}
        onOk={handleManagerConfirm}
        okText={t('bulk.apply')}
        cancelText={t('confirm.cancel')}
        okButtonProps={{ disabled: !selectedManagerId || !eligibleManagerCount }}
        destroyOnHidden
      >
        <Select
          showSearch
          placeholder={t('bulk.selectManager')}
          loading={loadingManagers}
          value={selectedManagerId}
          onChange={setSelectedManagerId}
          options={managerOptions}
          filterOption={(input, option) =>
            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
          style={{ width: '100%' }}
          autoFocus
        />
        {selectedManagerId && eligibleManagerCount === 0 && (
          <p className="bulk-bar__manager-hint">{t('bulk.noEligibleUsers')}</p>
        )}
        {selectedManagerId && eligibleManagerCount > 0 && (
          <p className="bulk-bar__manager-hint">
            {t('bulk.confirmAssignManager', {
              manager: selectedManagerName,
              count: eligibleManagerCount,
            })}
          </p>
        )}
      </Modal>
    </>
  );
}
