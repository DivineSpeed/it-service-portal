/**
 * ConfirmAction — Tooltip + Popconfirm + trigger composable.
 *
 * Every action column in every table uses this pattern.
 * Centralised here so we never repeat Tooltip/Popconfirm boilerplate.
 *
 * For icon buttons (default):
 *   <ConfirmAction tooltip="Delete" confirm="Are you sure?" icon={<DeleteOutlined />}
 *     onConfirm={handler} danger />
 *
 * For custom children (e.g. Switch):
 *   <ConfirmAction confirm="Toggle status?" onConfirm={handler}>
 *     <Switch checked={active} />
 *   </ConfirmAction>
 */

import { Button, Popconfirm, Tooltip } from 'antd';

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
  const trigger = children ?? (
    <Button type="text" size="small" danger={danger} icon={icon} />
  );

  // No confirmation needed — just wrap in tooltip (e.g. buttons that open modals)
  if (!confirm) {
    return tooltip ? <Tooltip title={tooltip}>{trigger}</Tooltip> : trigger;
  }

  const withConfirm = (
    <Popconfirm
      title={confirm}
      onConfirm={onConfirm}
      okType={danger ? 'danger' : 'primary'}
      okText={okText}
      cancelText={cancelText}
      placement={placement}
    >
      {trigger}
    </Popconfirm>
  );

  return tooltip ? <Tooltip title={tooltip}>{withConfirm}</Tooltip> : withConfirm;
}
