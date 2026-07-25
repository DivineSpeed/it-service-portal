/**
 * Request type definitions for scripts/seed/index.js (Sprint 2 + Phase 6.5).
 *
 * All 5 active types below are hand-authored TipTap JSON documents with
 * typed, owner-tagged Variable nodes (see lib/tiptap-template.js), each
 * transcribed verbatim from its real paper form under
 * docs/Requests/Engagements Utilisateurs/. The approval sign-off rows
 * (Favorable/Défavorable + signature) from those paper forms are
 * intentionally NOT reproduced in the body — they're auto-generated from
 * live ApprovalStep records in the live preview + PDF trailer, not authored
 * content.
 *
 * "Accès Internet", "PC Portable" and "Accès VPN" mirror the exact content
 * currently live in the DB (pulled directly from a running instance — they'd
 * drifted from admin edits made after the original 6B seed was written, and
 * re-running the old seed would have silently regressed them).
 *
 * "Demande adresse mail" and "Dérogation IP" are new for Phase 6.5 — the
 * remaining French-language paper forms ported to this engine.
 * "Engagement tablette" stays deactivated (Arabic/RTL content, deferred).
 */

const SYSTEM_LOGO_URL = '/api/v1/template-assets/system/dick.png';

// ─── TipTap doc helpers ────────────────────────────────────────────────────────

const text = (value, bold = false) => ({
  type: 'text',
  text: value,
  ...(bold && { marks: [{ type: 'bold' }] }),
});
const paragraph = (...content) => ({ type: 'paragraph', content });
const heading = (level, value) => ({ type: 'heading', attrs: { level }, content: [text(value)] });
const bulletItem = (...content) => ({ type: 'listItem', content: [paragraph(...content)] });
const bulletList = (...items) => ({ type: 'bulletList', content: items });
const blockquote = (...paragraphs) => ({ type: 'blockquote', content: paragraphs });
const variable = (attrs) => ({ type: 'variable', attrs });

/** Shared letterhead: DICK Group logo + Date/Filiale/Site, identical across every type. */
function letterhead() {
  return {
    type: 'table',
    attrs: { borderless: true },
    content: [{
      type: 'tableRow',
      content: [
        {
          type: 'tableCell',
          attrs: { align: null, colspan: 1, rowspan: 1, colwidth: [498] },
          content: [
            { type: 'image', attrs: { alt: 'DICK Group', src: SYSTEM_LOGO_URL, align: 'left', title: null, width: 72, height: null } },
            { type: 'heading', attrs: { level: 1, textAlign: 'left' }, content: [text('DICK Group')] },
            { type: 'paragraph', attrs: { textAlign: 'left' }, content: [text('Filiale de Poulina Group Holding')] },
          ],
        },
        {
          type: 'tableCell',
          attrs: { align: null, colspan: 1, rowspan: 1, colwidth: null },
          content: [
            {
              type: 'paragraph', attrs: { textAlign: 'left' }, content: [
                text('Date : '),
                variable({
                  name: 'date', type: 'date', label: 'Date', owner: 'REQUESTER',
                  value: null, options: null, prefill: 'submissionDate', required: true,
                }),
              ],
            },
            {
              type: 'paragraph', attrs: { textAlign: 'left' }, content: [
                text('Filiale : '),
                variable({
                  name: 'subsidiary', type: 'text', label: 'Filiale', owner: 'REQUESTER',
                  value: null, options: null, prefill: 'subsidiary', required: false,
                }),
              ],
            },
            {
              type: 'paragraph', attrs: { textAlign: 'left' }, content: [
                text('Site : '),
                variable({
                  name: 'site', type: 'text', label: 'Site', owner: 'REQUESTER',
                  value: null, options: null, prefill: 'site', required: false,
                }),
              ],
            },
          ],
        },
      ],
    }],
  };
}

function withLetterhead(...body) {
  return {
    type: 'doc',
    content: [letterhead(), { type: 'horizontalRule' }, { type: 'paragraph', attrs: { textAlign: null } }, ...body],
  };
}

const ACCESS_HOURS_OPTIONS = [
  { value: 'all_day',   label: 'Toute la journée' },
  { value: 'morning',   label: 'Le matin' },
  { value: 'afternoon', label: "L'après-midi" },
  { value: 'after_18',  label: 'Après 18h00' },
];

// ─── Accès Internet (STANDARD) ─────────────────────────────────────────────────

const internetTemplateDoc = withLetterhead(
  heading(1, "Demande d'accès à Internet"),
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
  ),
  paragraph(
    text('Service : ', true),
    variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
  ),
  paragraph(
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
  heading(2, 'Avis chef hiérarchique'),
  paragraph(
    text("Horaires d'accès demandés : ", true),
    variable({
      name: 'accessHours', label: "Horaires d'accès demandés", type: 'dropdown', required: true, owner: 'LINE_MANAGER',
      options: ACCESS_HOURS_OPTIONS,
    }),
  ),
);

// ─── PC Portable (STANDARD) ────────────────────────────────────────────────────

const pcPortableTemplateDoc = withLetterhead(
  heading(1, "Fiche d'Engagement — Utilisation d'un PC Portable"),
  paragraph(
    text('Service : ', true),
    variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
    text('  Nom et Prénom : ', true),
    variable({ name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, owner: 'REQUESTER', prefill: 'fullName' }),
  ),
  heading(2, 'Déclaration'),
  paragraph(text('Je soussigné(e) déclare avoir à ma disposition un PC Portable dont la configuration est mentionnée ci-dessous :')),
  paragraph(
    text('Marque : ', true),
    variable({ name: 'marque', label: 'Marque', type: 'text', required: true, owner: 'REQUESTER' }),
  ),
  paragraph(
    text('Configuration : ', true),
    variable({ name: 'configuration', label: 'Configuration', type: 'text', required: true, owner: 'REQUESTER' }),
  ),
  paragraph(
    text('Accessoires : ', true),
    variable({ name: 'accessoires', label: 'Accessoires', type: 'text', required: false, owner: 'REQUESTER' }),
  ),
  paragraph(
    text('N° de série : ', true),
    variable({ name: 'serialNumber', label: 'N° de série', type: 'text', required: true, owner: 'REQUESTER' }),
  ),
  heading(2, 'Utilisation professionnelle'),
  paragraph(
    variable({
      name: 'usageType', label: 'Ce PC portable est utilisé pour', type: 'dropdown', required: true, owner: 'REQUESTER',
      options: [
        { value: 'mobility', label: 'Utilisation en déplacement' },
        { value: 'home', label: 'Utilisation à domicile' },
        { value: 'fixed', label: 'Utilisation uniquement comme PC fixe' },
        { value: 'other', label: 'Autres besoins' },
      ],
    }),
  ),
  heading(2, 'Engagements de sécurité'),
  bulletList(
    bulletItem(
      text('Respecter rigoureusement les consignes d’utilisation indiquées par le service informatique, en particulier celles relatives aux '),
      text('sauvegardes', true),
      text(' et aux '),
      text('virus', true),
      text('.'),
    ),
    bulletItem(text('Ne pas modifier la configuration de ce PC.')),
    bulletItem(
      text('Toute nouvelle installation de programmes sera faite '),
      text('uniquement', true),
      text(' par le service informatique.'),
    ),
  ),
);

// ─── Accès VPN (EXTENDED) ───────────────────────────────────────────────────────

const vpnTemplateDoc = withLetterhead(
  heading(1, 'Fiche d’accès à distance (VPN)'),
  heading(2, 'Informations du demandeur'),
  paragraph(
    text('Nom et Prénom : ', true),
    variable({ name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, owner: 'REQUESTER', prefill: 'fullName' }),
  ),
  paragraph(
    text('Service : ', true),
    variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
  ),
  heading(2, "Type d'accès"),
  paragraph(
    text('Période : ', true),
    variable({
      name: 'periodType', label: 'Période', type: 'dropdown', required: true, owner: 'REQUESTER',
      options: [
        { value: 'temporary', label: 'Accès temporaire' },
        { value: 'permanent', label: 'Accès permanent' },
      ],
    }),
  ),
  paragraph(
    text("Type d'accès : ", true),
    variable({
      name: 'accessType', label: "Type d'accès", type: 'dropdown', required: true, owner: 'REQUESTER',
      options: [
        { value: 'full', label: 'Accès totale' },
        { value: 'personalized', label: 'Accès personnalisé' },
      ],
    }),
  ),
  heading(2, 'Besoins et applications'),
  paragraph(variable({ name: 'needs', label: 'Besoin', type: 'multiline', required: true, owner: 'REQUESTER' })),
  paragraph(variable({ name: 'applications', label: 'Applications et systèmes à utiliser', type: 'multiline', required: true, owner: 'REQUESTER' })),
  heading(2, 'Engagements'),
  blockquote(
    paragraph(
      text("L'accès distant est destiné "),
      text('uniquement', true),
      text(' à des utilisations professionnelles en relation directe avec la nature des fonctions du demandeur.'),
    ),
  ),
  bulletList(
    bulletItem(
      text('Les mots de passe '),
      text('ne doivent pas', true),
      text(" être communiqués à d'autres personnes."),
    ),
    bulletItem(
      text('En cas de perte du '),
      text('TOKEN', true),
      text(', l’utilisateur devra prendre en charge son renouvellement.'),
    ),
  ),
  paragraph(text("Je m'engage à respecter les procédures et règles de sécurité informatique en vigueur.", true)),
  heading(2, 'Équipement de sécurité'),
  paragraph(
    text('Token — N° de série : ', true),
    variable({ name: 'tokenSerial', label: 'Token — N° de série', type: 'text', required: true, owner: 'INFO_RESP_DICK' }),
  ),
  paragraph(
    text('Device mobile — N° de série : ', true),
    variable({ name: 'deviceSerial', label: 'Device mobile — N° de série', type: 'text', required: true, owner: 'INFO_RESP_DICK' }),
  ),
  paragraph(
    text('Période souhaitée — Du : ', true),
    variable({ name: 'periodStart', label: 'Période souhaitée — Du', type: 'date', required: true, owner: 'INFO_RESP_DICK' }),
    text('  Au : ', true),
    variable({
      name: 'periodEnd', label: 'Période souhaitée — Au', type: 'date', required: true, owner: 'INFO_RESP_DICK',
      compareField: 'periodStart', disallowPast: true,
    }),
  ),
);

// ─── Demande adresse mail (STANDARD) — new for Phase 6.5 ───────────────────────

const emailTemplateDoc = withLetterhead(
  heading(1, 'Demande adresse mail'),
  paragraph(text('Domaine INTERNET : eddick.com.tn', true)),
  heading(2, 'Informations du demandeur'),
  paragraph(
    text('Nom et Prénom : ', true),
    variable({ name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, owner: 'REQUESTER', prefill: 'fullName' }),
  ),
  paragraph(
    text('Service : ', true),
    variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
  ),
  heading(2, 'Adresse mail demandée'),
  paragraph(variable({ name: 'requestedEmail', label: 'Adresse mail demandée (…@eddick.com.tn)', type: 'text', required: true, owner: 'REQUESTER' })),
  heading(2, 'Nature des informations à échanger'),
  paragraph(variable({ name: 'infoNature', label: 'Nature des informations à échanger', type: 'multiline', required: true, owner: 'REQUESTER' })),
  heading(2, 'Contacts externes'),
  paragraph(variable({ name: 'externalContacts', label: 'Contacts externes', type: 'multiline', required: false, owner: 'REQUESTER' })),
);

// ─── Dérogation IP (STANDARD_WITH_IT) — new for Phase 6.5 ──────────────────────

const ipTemplateDoc = withLetterhead(
  heading(1, "Dérogation — Changement d'adresse IP (PC / Portable)"),
  heading(2, 'Informations du demandeur'),
  paragraph(
    text('Nom : ', true),
    variable({ name: 'fullName', label: 'Nom', type: 'text', required: true, owner: 'REQUESTER', prefill: 'fullName' }),
  ),
  paragraph(
    text('Service : ', true),
    variable({ name: 'service', label: 'Service', type: 'text', required: true, owner: 'REQUESTER', prefill: 'department' }),
  ),
  paragraph(
    text('Durée : ', true),
    variable({ name: 'duration', label: 'Durée', type: 'text', required: true, owner: 'REQUESTER' }),
  ),
  heading(2, 'Motifs et impacts escomptés'),
  paragraph(variable({ name: 'motifs', label: 'Motifs et impacts escomptés', type: 'multiline', required: true, owner: 'REQUESTER' })),
);

// ─── Exports ────────────────────────────────────────────────────────────────────

export const REQUEST_TYPES = [
  {
    name:                'PC Portable',
    categorySlug:        'engagements',
    sortOrder:           1,
    description:         "Fiche d'engagement pour l'utilisation d'un PC portable professionnel.",
    approvalChainPreset: 'STANDARD',
    isActive:            true,
    formTemplate:        pcPortableTemplateDoc,
  },
  {
    name:                'Accès Internet',
    categorySlug:        'access',
    sortOrder:           1,
    description:         "Demande d'accès à Internet pour usage professionnel.",
    approvalChainPreset: 'STANDARD',
    isActive:            true,
    formTemplate:        internetTemplateDoc,
  },
  {
    name:                'Accès VPN',
    categorySlug:        'access',
    sortOrder:           2,
    description:         "Fiche d'accès à distance (VPN) pour usage professionnel.",
    approvalChainPreset: 'EXTENDED',
    isActive:            true,
    formTemplate:        vpnTemplateDoc,
  },
  {
    name:                'Demande adresse mail',
    categorySlug:        'access',
    sortOrder:           3,
    description:         "Demande de création d'une adresse mail @eddick.com.tn.",
    approvalChainPreset: 'STANDARD',
    isActive:            true,
    formTemplate:        emailTemplateDoc,
  },
  {
    name:                'Dérogation IP',
    categorySlug:        'access',
    sortOrder:           4,
    description:         "Dérogation — changement d'adresse IP (PC / Portable).",
    approvalChainPreset: 'STANDARD_WITH_IT',
    isActive:            true,
    formTemplate:        ipTemplateDoc,
  },
  {
    name:                'Engagement tablette',
    categorySlug:        'engagements',
    sortOrder:           2,
    description:         "Engagement pour l'utilisation d'une tablette numérique (règles d'usage et de sécurité) — contenu arabe/RTL, hors périmètre pour l'instant.",
    approvalChainPreset: 'EXECUTIVE_ONLY',
    isActive:            false,
    formTemplate: {
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        {
          name: 'acknowledgment',
          label: "Je m'engage à respecter les règles d'usage de la tablette (usage professionnel uniquement, pas d'installation non autorisée, protection contre l'accès non autorisé)",
          type: 'checkbox',
          required: true,
        },
      ],
    },
  },
];
