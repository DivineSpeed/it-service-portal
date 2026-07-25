import { useCallback, useEffect, useState } from 'react';
import { submitRequest } from '../../../../services/requests/requestsService';
import { saveSignature } from '../../../../services/signaturesService';

/**
 * Draft-submit confirmation modal's local state + confirm handler — split
 * out of MyRequestsPage; SubmitRequestModal itself stays presentational.
 * Signing only happens at actual submission: a draft save never touches the
 * signature, and redrawing here updates the user's saved default first —
 * the submit call itself never carries a signature payload, the backend
 * snapshots the current default.
 */
export function useSubmitRequestFlow({ run, t, refreshRequests, user, updateUser }) {
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [signatureValue, setSignatureValue] = useState(null);
  const [signatureDirty, setSignatureDirty] = useState(false);
  const [signatureError, setSignatureError] = useState(false);

  useEffect(() => {
    if (target) {
      setSignatureValue(user?.signatureImage ?? null);
      setSignatureDirty(false);
      setSignatureError(false);
    }
  }, [target, user?.signatureImage]);

  const openModal = useCallback((record) => setTarget(record), []);
  const closeModal = useCallback(() => setTarget(null), []);

  const onSignatureChange = useCallback((value) => {
    setSignatureValue(value);
    setSignatureDirty(true);
    setSignatureError(false);
  }, []);

  const confirm = useCallback(async () => {
    if (!signatureValue) {
      setSignatureError(true);
      return;
    }
    setSubmitting(true);
    try {
      if (signatureDirty) {
        const { url } = await saveSignature(signatureValue);
        updateUser({ signatureImage: url });
      }
      await run(() => submitRequest(target.id), {
        successMsg: t('new.submitted'),
        onSuccess: () => {
          closeModal();
          refreshRequests();
        },
      });
    } finally {
      setSubmitting(false);
    }
  }, [run, t, refreshRequests, target, signatureValue, signatureDirty, updateUser, closeModal]);

  return {
    target, submitting, signatureValue, signatureError,
    openModal, closeModal, confirm, onSignatureChange,
  };
}
