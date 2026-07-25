import { RootTemplateModel } from '../../models/requests/root-template.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { assertFound } from '../../lib/api/assertFound.js';
import { validateTemplateDoc } from '../../lib/requests/tiptap-template.js';

// The root template only ever seeds static, requester-facing content (a
// letterhead) — there's no real approval chain to resolve owners against,
// so `approvalChainPreset: 'NONE'` (an empty step list) reuses the existing
// owner-vs-chain check to enforce REQUESTER-only ownership, no special-casing.
const NO_CHAIN = 'NONE';

export async function getRootTemplate() {
  const row = assertFound(await RootTemplateModel.get(), 'Root template not found');
  return row.content;
}

export async function updateRootTemplate(content, actorId) {
  validateTemplateDoc(content, { approvalChainPreset: NO_CHAIN });

  const row = await RootTemplateModel.update(content);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.ROOT_TEMPLATE_UPDATED,
    entityType: ENTITY_TYPES.ROOT_TEMPLATE,
    entityId:   row.id,
    details:    'Updated root/letterhead template',
    userId:     actorId,
  });

  return row.content;
}
