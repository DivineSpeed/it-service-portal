/**
 * Request type definitions for prisma/seed.js (Sprint 2).
 *
 * "Accès Internet" is the Phase 6B–6G contract-engine pilot: its
 * `formTemplate` is a hand-authored TipTap JSON document with typed,
 * owner-tagged Variable nodes (see lib/tiptap-template.js), transcribed
 * verbatim from docs/Requests/Engagements Utilisateurs/internet.md. The
 * approval sign-off rows (Favorable/Défavorable + signature) from that
 * paper form are intentionally NOT reproduced in the body — they're
 * auto-generated from live ApprovalStep records in the PDF trailer
 * (Phase 6E), not authored content.
 *
 * The other 5 types keep their pre-6B flat `{ fields: [...] }` shape and
 * are deactivated until they're ported to the new engine (out of scope for
 * this pilot — see docs/sprint2-request-management.md Phase 6B–6G).
 */

const acknowledgmentField = {
  name:     'acknowledgment',
  label:    'Lu et approuvé — Je confirme avoir pris connaissance des engagements ci-dessus',
  type:     'checkbox',
  required: true,
};

// ─── TipTap doc helpers (Accès Internet pilot only) ───────────────────────────

const text = (value, bold = false) => ({
  type: 'text',
  text: value,
  ...(bold && { marks: [{ type: 'bold' }] }),
});
const hardBreak = () => ({ type: 'hardBreak' });
const paragraph = (...content) => ({ type: 'paragraph', content });
const heading = (level, value) => ({ type: 'heading', attrs: { level }, content: [text(value)] });
const bulletItem = (...content) => ({ type: 'listItem', content: [paragraph(...content)] });
const bulletList = (...items) => ({ type: 'bulletList', content: items });
const blockquote = (...paragraphs) => ({ type: 'blockquote', content: paragraphs });
const variable = (attrs) => ({ type: 'variable', attrs });

const ACCESS_HOURS_OPTIONS = [
  { value: 'all_day',   label: 'Toute la journée' },
  { value: 'morning',   label: 'Le matin' },
  { value: 'afternoon', label: "L'après-midi" },
  { value: 'after_18',  label: 'Après 18h00' },
];

const internetTemplateDoc = {
  type: 'doc',
  content: [
    heading(1, "Demande d'accès à Internet"),
    paragraph(
      text('Filiale : ', true),
      variable({ name: 'filiale', label: 'Filiale', type: 'text', required: true, owner: 'REQUESTER', prefill: 'subsidiary' }),
      hardBreak(),
      text('Date : ', true),
      variable({ name: 'date', label: 'Date', type: 'date', required: true, owner: 'REQUESTER', prefill: 'submissionDate' }),
    ),
    paragraph(
      text('Type de demande : ', true),
      variable({
        name: 'requestKind', label: 'Type de demande', type: 'dropdown', required: true, owner: 'REQUESTER',
        options: [
          { value: 'new', label: 'Nouvelle demande' },
          { value: 'renewal', label: 'Renouvellement' },
        ],
      }),
    ),
    heading(2, 'Informations du demandeur'),
    paragraph(
      text('Nom et Prénom : ', true),
      variable({ name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, owner: 'REQUESTER', prefill: 'fullName' }),
      hardBreak(),
      text('Service : ', true),
      variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
      hardBreak(),
      text('Ancienneté : ', true),
      variable({ name: 'seniority', label: 'Ancienneté', type: 'text', required: true, owner: 'REQUESTER' }),
    ),
    heading(2, 'Motifs, impacts escomptés'),
    paragraph(
      variable({ name: 'motifs', label: 'Motifs, impacts escomptés', type: 'multiline', required: true, owner: 'REQUESTER' }),
    ),
    heading(2, 'Engagements'),
    bulletList(
      bulletItem(
        text("L'accès à Internet est destiné "),
        text('uniquement', true),
        text(' à des utilisations professionnelles en relation directe avec la nature des fonctions du demandeur.'),
      ),
      bulletItem(
        text('Le mot de passe '),
        text('ne doit pas', true),
        text(" être communiqué à d'autres personnes."),
      ),
      bulletItem(
        text('Il est '),
        text('strictement interdit', true),
        text(' de télécharger des utilitaires, programmes ou fichiers non professionnels.'),
      ),
    ),
    blockquote(
      paragraph(text('Déclaration :', true)),
      paragraph(text("Je déclare avoir pris connaissance que tout abus lors de mes accès à Internet entraînerait la suspension immédiate et automatique de ma connexion.")),
    ),
    paragraph(
      text('Lu et approuvé', true),
      hardBreak(),
      text('Signature : ', true),
      variable({ name: 'employeeSignature', label: 'Signature', type: 'signature', required: true, owner: 'REQUESTER' }),
    ),
    heading(2, 'Avis hiérarchiques'),
    heading(3, 'Avis chef hiérarchique'),
    paragraph(
      text("Horaires d'accès demandés : ", true),
      variable({
        name: 'accessHours', label: "Horaires d'accès demandés", type: 'dropdown', required: true, owner: 'LINE_MANAGER',
        options: ACCESS_HOURS_OPTIONS,
      }),
    ),
  ],
};

export const REQUEST_TYPES = [
  {
    name:                'Engagement PC portable',
    categorySlug:        'engagements',
    sortOrder:           1,
    description:         'Fiche d\'engagement pour l\'utilisation d\'un PC portable professionnel.',
    approvalChainPreset: 'NONE',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'filiale', label: 'Filiale', type: 'text', required: true },
        { name: 'service', label: 'Service', type: 'text', required: true, prefill: 'department' },
        { name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, prefill: 'fullName' },
        { name: 'marque', label: 'Marque', type: 'text', required: true },
        { name: 'configuration', label: 'Configuration', type: 'text', required: true },
        { name: 'accessoires', label: 'Accessoires', type: 'text' },
        { name: 'serialNumber', label: 'N° de série', type: 'text', required: true },
        {
          name: 'usageType', label: 'Utilisation professionnelle', type: 'select', required: true,
          options: [
            { value: 'mobility', label: 'Utilisation en déplacement' },
            { value: 'home', label: 'Utilisation à domicile' },
            { value: 'fixed', label: 'Utilisation uniquement comme PC fixe' },
            { value: 'other', label: 'Autres besoins' },
          ],
        },
        { name: 'usageOther', label: 'Préciser (si autres besoins)', type: 'text' },
        acknowledgmentField,
      ],
    },
  },
  {
    name:                'Accès Internet',
    categorySlug:        'access',
    sortOrder:           1,
    description:         'Demande d\'accès à Internet pour usage professionnel.',
    approvalChainPreset: 'STANDARD',
    isActive:            true,
    formTemplate:        internetTemplateDoc,
  },
  {
    name:                'Demande adresse mail',
    categorySlug:        'access',
    sortOrder:           2,
    description:         'Demande de création d\'une adresse mail @eddick.com.tn.',
    approvalChainPreset: 'STANDARD',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, prefill: 'fullName' },
        { name: 'filiale', label: 'Filiale', type: 'text', required: true },
        { name: 'service', label: 'Service', type: 'text', required: true, prefill: 'department' },
        { name: 'requestedEmail', label: 'Adresse mail demandée', type: 'text', required: true, placeholder: 'prenom.nom@eddick.com.tn' },
        { name: 'infoNature', label: 'Nature des informations à échanger', type: 'textarea', required: true, rows: 4 },
        { name: 'externalContacts', label: 'Contacts externes', type: 'textarea', rows: 3 },
        acknowledgmentField,
      ],
    },
  },
  {
    name:                'Accès VPN',
    categorySlug:        'access',
    sortOrder:           3,
    description:         'Fiche d\'accès à distance (VPN) pour usage professionnel.',
    approvalChainPreset: 'EXTENDED',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'filiale', label: 'Filiale', type: 'text', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, prefill: 'fullName' },
        { name: 'service', label: 'Service', type: 'text', required: true, prefill: 'department' },
        {
          name: 'periodType', label: 'Période', type: 'select', required: true,
          options: [
            { value: 'temporary', label: 'Accès temporaire' },
            { value: 'permanent', label: 'Accès permanent' },
          ],
        },
        {
          name: 'accessType', label: 'Type d\'accès', type: 'select', required: true,
          options: [
            { value: 'full', label: 'Accès totale' },
            { value: 'personalized', label: 'Accès personnalisé' },
          ],
        },
        { name: 'needs', label: 'Besoins', type: 'textarea', required: true, rows: 3 },
        { name: 'applications', label: 'Applications et systèmes à utiliser', type: 'textarea', required: true, rows: 3 },
        { name: 'tokenSerial', label: 'Token — N° de série', type: 'text' },
        { name: 'deviceSerial', label: 'Device mobile — N° de série', type: 'text' },
        { name: 'periodStart', label: 'Période souhaitée — Du', type: 'date' },
        { name: 'periodEnd', label: 'Période souhaitée — Au', type: 'date' },
        acknowledgmentField,
      ],
    },
  },
  {
    name:                'Dérogation IP',
    categorySlug:        'access',
    sortOrder:           4,
    description:         'Dérogation — changement d\'adresse IP (PC / Portable).',
    approvalChainPreset: 'STANDARD_WITH_IT',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'filiale', label: 'Filiale', type: 'text', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'fullName', label: 'Nom', type: 'text', required: true, prefill: 'fullName' },
        { name: 'service', label: 'Service', type: 'text', required: true, prefill: 'department' },
        { name: 'duration', label: 'Durée', type: 'text', required: true },
        { name: 'motifs', label: 'Motifs et impacts escomptés', type: 'textarea', required: true, rows: 6 },
        acknowledgmentField,
      ],
    },
  },
  {
    name:                'Engagement tablette',
    categorySlug:        'engagements',
    sortOrder:           2,
    description:         'Engagement pour l\'utilisation d\'une tablette numérique (règles d\'usage et de sécurité).',
    approvalChainPreset: 'EXECUTIVE_ONLY',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        {
          name: 'acknowledgment',
          label: 'Je m\'engage à respecter les règles d\'usage de la tablette (usage professionnel uniquement, pas d\'installation non autorisée, protection contre l\'accès non autorisé)',
          type: 'checkbox',
          required: true,
        },
      ],
    },
  },
];
