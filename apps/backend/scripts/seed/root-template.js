/**
 * root-template.js — initial content for the `RootTemplate` singleton
 * row (see scripts/seed/index.js). Mirrors
 * apps/frontend/src/features/requests/shared/tiptap/template.js's
 * ROOT_TEMPLATE_DOC byte-for-byte at the time this seed was written — after
 * that, the two diverge on purpose: the frontend constant is now unused
 * (RequestTypeEditorPage fetches this seeded/admin-edited row instead), kept
 * only as historical reference for what a fresh install starts from.
 */

const SYSTEM_LOGO_URL = '/api/v1/template-assets/system/dick.png';

function rightAlignedField({ label, name, type, prefill, required = false }) {
  return {
    type: 'paragraph',
    attrs: { textAlign: 'right' },
    content: [
      { type: 'text', text: `${label} : ` },
      {
        type: 'variable',
        attrs: {
          name, label, type, required, owner: 'REQUESTER', prefill, options: null, value: null,
        },
      },
    ],
  };
}

export const ROOT_TEMPLATE_DOC = {
  type: 'doc',
  content: [
    {
      type: 'table',
      attrs: { borderless: true },
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              content: [
                { type: 'image', attrs: { src: SYSTEM_LOGO_URL, alt: 'DICK Group', align: 'left', width: 72 } },
                {
                  type: 'heading',
                  attrs: { level: 1, textAlign: 'left' },
                  content: [{ type: 'text', text: 'DICK Group' }],
                },
                {
                  type: 'paragraph',
                  attrs: { textAlign: 'left' },
                  content: [{ type: 'text', text: 'Filiale de Poulina Group Holding' }],
                },
              ],
            },
            {
              type: 'tableCell',
              content: [
                rightAlignedField({
                  label: 'Date', name: 'date', type: 'date', prefill: 'submissionDate', required: true,
                }),
                rightAlignedField({
                  label: 'Filiale', name: 'subsidiary', type: 'text', prefill: 'subsidiary',
                }),
                rightAlignedField({
                  label: 'Site', name: 'site', type: 'text', prefill: 'site',
                }),
              ],
            },
          ],
        },
      ],
    },
    { type: 'horizontalRule' },
    { type: 'paragraph' },
  ],
};
