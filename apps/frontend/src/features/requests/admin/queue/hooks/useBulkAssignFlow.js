import { useCallback, useState } from 'react';

/**
 * Bulk-assign modal's local state + confirm handler — delegates the actual
 * mutation to whichever `handleBulkAction` runner the page already has
 * (useBulkRequestActions's `assign` action), just owns the modal's own
 * open/target-admin state.
 */
export function useBulkAssignFlow(handleBulkAction) {
  const [open, setOpen] = useState(false);
  const [assignTo, setAssignTo] = useState(undefined);

  const openModal = useCallback(() => {
    setAssignTo(undefined);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setAssignTo(undefined);
  }, []);

  const confirm = useCallback(async () => {
    await handleBulkAction('assign', { assigneeUserId: assignTo });
    closeModal();
  }, [handleBulkAction, assignTo, closeModal]);

  return { open, assignTo, setAssignTo, openModal, closeModal, confirm };
}
