/**
 * SignaturePad — drawn-signature capture, controlled like a normal Form.Item
 * (value = base64 PNG data URL, onChange fires on stroke end). Customary
 * digital signature only — not a cryptographic/legally-binding signature.
 */

import { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import './SignaturePad.css';

export default function SignaturePad({ value, onChange, disabled = false }) {
  const { t } = useTranslation('requests');
  const padRef = useRef(null);

  function handleEnd() {
    if (disabled || !padRef.current) return;
    onChange?.(padRef.current.isEmpty() ? null : padRef.current.toDataURL('image/png'));
  }

  function handleClear() {
    padRef.current?.clear();
    onChange?.(null);
  }

  if (value) {
    return (
      <div className="signature-pad">
        <img src={value} alt="" className="signature-pad__preview" />
        {!disabled && (
          <Button size="small" onClick={handleClear}>{t('approvals.signature.clear')}</Button>
        )}
      </div>
    );
  }

  return (
    <div className="signature-pad">
      <SignatureCanvas
        ref={padRef}
        penColor="#1f2937"
        canvasProps={{ className: 'signature-pad__canvas' }}
        onEnd={handleEnd}
      />
      {!disabled && (
        <Button size="small" onClick={handleClear}>{t('approvals.signature.clear')}</Button>
      )}
    </div>
  );
}
