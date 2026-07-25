import { useCallback, useState } from 'react';
import { completeRequest } from '../../../../../services/requests/requestsService';

/**
 * Complete-request modal's local state + confirm handler — split out of
 * RequestsQueuePage; CompleteRequestModal itself stays presentational.
 */
export function useCompleteRequestFlow({ run, t, refreshRequests }) {
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState(null);
  const [outcome, setOutcome] = useState('SUCCESS');
  const [comment, setComment] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);

  const openModal = useCallback((record) => {
    setRequest(record);
    setOutcome('SUCCESS');
    setComment('');
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setRequest(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!request) return;
    setConfirmLoading(true);
    await run(
      () => completeRequest(request.id, { outcome, comment: comment.trim() || undefined }),
      {
        successMsg: t('queue.completed'),
        onSuccess: () => {
          closeModal();
          refreshRequests();
        },
      },
    );
    setConfirmLoading(false);
  }, [request, outcome, comment, run, t, refreshRequests, closeModal]);

  return {
    open, request, outcome, setOutcome, comment, setComment, confirmLoading,
    openModal, closeModal, confirm,
  };
}
