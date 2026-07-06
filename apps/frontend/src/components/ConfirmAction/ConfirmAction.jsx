/**
 * ConfirmAction — Tooltip + Popconfirm + trigger composable.
 *
 * okText / cancelText default to users:confirm.yes / users:confirm.cancel
 * when not provided explicitly.
 */

import { Button, Popconfirm, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';

export default function ConfirmAction({
  tooltip,
  confirm,
  onConfirm,
  icon,
  danger  = false,
  okText,
  cancelText,
  placement = 'topRight',
  children,
}) {
  const { t } = useTranslation('users');
  const resolvedOkText     = okText     ?? t('confirm.yes');
  const resolvedCancelText = cancelText ?? t('confirm.cancel');

  const trigger = children ?? (
    <Button type="text" size="small" danger={danger} icon={icon} />
  );

  if (!confirm) {
    return tooltip ? <Tooltip title={tooltip}>{trigger}</Tooltip> : trigger;
  }

  const withConfirm = (
    <Popconfirm
      title={confirm}
      onConfirm={onConfirm}
      okType={danger ? 'danger' : 'primary'}
      okText={resolvedOkText}
      cancelText={resolvedCancelText}
      placement={placement}
    >
      {trigger}
    </Popconfirm>
  );

  return tooltip ? <Tooltip title={tooltip}>{withConfirm}</Tooltip> : withConfirm;
}
