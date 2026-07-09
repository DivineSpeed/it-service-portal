import { useMemo } from 'react';
import { Tooltip } from 'antd';
import {
  EyeOutlined,
  EditOutlined,
  StopOutlined,
  CheckCircleOutlined,
  FilePdfOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import ConfirmAction from '../../../../components/ConfirmAction/ConfirmAction';
import ApprovalPresetBadge from '../../../../components/ApprovalPresetBadge/ApprovalPresetBadge';

export function useRequestTypesColumns({ msgApi, onDeactivate, onReactivate }) {
  const { t } = useTranslation('requests');

  return useMemo(() => [
    {
      title: t('catalog.typeName'),
      dataIndex: 'name',
      key: 'name',
      render: (name, rt) => (
        <div className="req-catalog__type-name">
          <span>{name}</span>
          {!rt.isActive && <span className="req-catalog__inactive-pill">({t('catalog.inactive')})</span>}
        </div>
      ),
    },
    {
      title: t('catalog.preset'),
      dataIndex: 'approvalChainPreset',
      key: 'preset',
      width: 220,
      render: (preset) => <ApprovalPresetBadge preset={preset} />,
    },
    {
      title: t('catalog.actions'),
      key: 'actions',
      width: 200,
      render: (_, rt) => (
        <div className="adt__actions" onClick={(e) => e.stopPropagation()} role="presentation">
          <Tooltip title={t('catalog.view')}>
            <button type="button" className="adt__icon-btn" onClick={() => msgApi.info(t('catalog.todoViewType'))}>
              <EyeOutlined />
            </button>
          </Tooltip>
          <Tooltip title={t('catalog.edit')}>
            <button type="button" className="adt__icon-btn" onClick={() => msgApi.info(t('catalog.todoEditType'))}>
              <EditOutlined />
            </button>
          </Tooltip>
          <Tooltip title={t('catalog.exportPdf')}>
            <button type="button" className="adt__icon-btn" onClick={() => msgApi.info(t('catalog.todoExportPdf'))}>
              <FilePdfOutlined />
            </button>
          </Tooltip>

          {rt.isActive ? (
            <ConfirmAction
              tooltip={t('catalog.deactivate')}
              icon={<StopOutlined />}
              danger
              confirm={t('catalog.confirmDeactivateType', { name: rt.name })}
              onConfirm={() => onDeactivate(rt)}
            />
          ) : (
            <Tooltip title={t('catalog.reactivate')}>
              <button type="button" className="adt__icon-btn" onClick={() => onReactivate(rt)}>
                <CheckCircleOutlined />
              </button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ], [t, msgApi, onDeactivate, onReactivate]);
}
