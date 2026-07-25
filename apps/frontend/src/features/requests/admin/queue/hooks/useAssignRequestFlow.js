import { useCallback, useState } from 'react';
import { assignRequest } from '../../../../../services/requests/requestsService';

/**
 * Single-request assign modal's local state + confirm handler — split out
 * of RequestsQueuePage; AssignRequestModal itself stays presentational.
 */
export function useAssignRequestFlow({ run, t, refreshRequests }) {
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState(null);
  const [assignTo, setAssignTo] = useState(undefined);

  const openModal = useCallback((record) => {
    setRequest(record);
    setAssignTo(record.assignee?.id ?? undefined);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setRequest(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!request) return;
    await run(() => assignRequest(request.id, assignTo ?? null), {
      successMsg: t('queue.assigned'),
      onSuccess: () => {
        closeModal();
        refreshRequests();
      },
    });
  }, [request, assignTo, run, t, refreshRequests, closeModal]);

  return { open, request, assignTo, setAssignTo, openModal, closeModal, confirm };
}
