/**
 * SignaturePad — drawn-signature capture, controlled like a normal Form.Item
 * (value = base64 PNG data URL, onChange fires on stroke end). Customary
 * digital signature only — not a cryptographic/legally-binding signature.
 */

import { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Tooltip } from 'antd';
import { DeleteOutlined, CheckCircleFilled, EditOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import './SignaturePad.css';

export default function SignaturePad({ value, onChange, disabled = false }) {
  const { t } = useTranslation('requests');
  const padRef = useRef(null);
  const [isEmpty, setIsEmpty] = useState(true);

  function handleBegin() {
    if (disabled) return;
    // Hide the hint the instant a stroke starts, not just once it ends —
    // otherwise it stays painted on top of the in-progress stroke (it's
    // later in the DOM) for as long as the pen is still down.
    setIsEmpty(false);
  }

  function handleEnd() {
    if (disabled || !padRef.current) return;
    const empty = padRef.current.isEmpty();
    setIsEmpty(empty);
    onChange?.(empty ? null : padRef.current.toDataURL('image/png'));
  }

  function handleClear() {
    padRef.current?.clear();
    setIsEmpty(true);
    onChange?.(null);
  }

  const clearButton = !disabled && (
    <Tooltip title={t('approvals.signature.clear')}>
      <button
        type="button"
        className="signature-pad__clear-btn"
        onClick={handleClear}
        aria-label={t('approvals.signature.clear')}
      >
        <DeleteOutlined />
      </button>
    </Tooltip>
  );

  if (value) {
    return (
      <div className="signature-pad signature-pad--filled">
        <div className="signature-pad__frame">
          <img src={value} alt="" className="signature-pad__preview" />
          {clearButton}
          <span className="signature-pad__badge">
            <CheckCircleFilled /> {t('approvals.signature.captured')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="signature-pad">
      <div className="signature-pad__frame">
        <SignatureCanvas
          ref={padRef}
          penColor="#0d1b2a"
          canvasProps={{ className: 'signature-pad__canvas' }}
          onBegin={handleBegin}
          onEnd={handleEnd}
        />
        <div className="signature-pad__baseline" aria-hidden />
        {isEmpty && (
          <span className="signature-pad__hint">
            <EditOutlined /> {t('approvals.signature.hint')}
          </span>
        )}
        {!isEmpty && clearButton}
      </div>
    </div>
  );
}
