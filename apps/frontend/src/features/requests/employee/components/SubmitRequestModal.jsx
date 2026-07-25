import { Modal } from 'antd';
import { useTranslation } from 'react-i18next';
import SignaturePad from '../../../../components/SignaturePad/SignaturePad';
import '../../../../components/SignaturePad/SignatureField.css';

/** SubmitRequestModal — draft-submit confirmation + required signature capture. */
export default function SubmitRequestModal({
  target, submitting, signatureValue, signatureError,
  onSignatureChange, onCancel, onConfirm,
}) {
  const { t } = useTranslation('requests');

  return (
    <Modal
      title={target ? t('actions.confirmSubmit', { title: target.title }) : ''}
      open={Boolean(target)}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={t('actions.submit')}
      confirmLoading={submitting}
      destroyOnHidden
    >
      <div className="signature-field">
        <label className="signature-field__label">
          {t('approvals.signature.label')}
          <span className="signature-field__required">*</span>
        </label>
        <SignaturePad value={signatureValue} onChange={onSignatureChange} />
        {signatureError && (
          <div className="signature-field__error">{t('approvals.signature.required')}</div>
        )}
      </div>
    </Modal>
  );
}
