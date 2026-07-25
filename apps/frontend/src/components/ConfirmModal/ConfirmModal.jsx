import { Modal } from 'antd';

/**
 * Shared scaffolding for a blocking confirm dialog (title/onCancel/onOk/
 * okText/loading/destroyOnHidden) — every consumer only differs in its body
 * content, passed as children.
 */
export default function ConfirmModal({
  open,
  title,
  okText,
  cancelText,
  danger = false,
  loading = false,
  onCancel,
  onConfirm,
  children,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={okText}
      cancelText={cancelText}
      okType={danger ? 'danger' : 'primary'}
      okButtonProps={{ loading }}
      destroyOnHidden
    >
      {children}
    </Modal>
  );
}
