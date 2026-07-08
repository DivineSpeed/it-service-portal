/**
 * Request type definitions for prisma/seed.js (Sprint 2).
 * Mapped from docs/Requests/Engagements Utilisateurs/*.md
 */

const acknowledgmentField = {
  name:     'acknowledgment',
  label:    'Lu et approuvé — Je confirme avoir pris connaissance des engagements ci-dessus',
  type:     'checkbox',
  required: true,
};

export const REQUEST_TYPES = [
  {
    name:                'Engagement PC portable',
    categorySlug:        'engagements',
    sortOrder:           1,
    description:         'Fiche d\'engagement pour l\'utilisation d\'un PC portable professionnel.',
    approvalChainPreset: 'NONE',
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
    formTemplate: {
      fields: [
        { name: 'filiale', label: 'Filiale', type: 'text', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        {
          name: 'requestKind', label: 'Type de demande', type: 'select', required: true,
          options: [
            { value: 'new', label: 'Nouvelle demande' },
            { value: 'renewal', label: 'Renouvellement' },
          ],
        },
        { name: 'fullName', label: 'Nom et Prénom', type: 'text', required: true, prefill: 'fullName' },
        { name: 'service', label: 'Service', type: 'text', required: true, prefill: 'department' },
        { name: 'seniority', label: 'Ancienneté', type: 'text', required: true },
        { name: 'motifs', label: 'Motifs, impacts escomptés', type: 'textarea', required: true, rows: 5 },
        {
          name: 'accessHours', label: 'Horaires d\'accès demandés', type: 'select', required: true,
          options: [
            { value: 'all_day', label: 'Toute la journée' },
            { value: 'morning', label: 'Le matin' },
            { value: 'afternoon', label: 'L\'après-midi' },
            { value: 'after_18', label: 'Après 18h00' },
          ],
        },
        acknowledgmentField,
      ],
    },
  },
  {
    name:                'Demande adresse mail',
    categorySlug:        'access',
    sortOrder:           2,
    description:         'Demande de création d\'une adresse mail @eddick.com.tn.',
    approvalChainPreset: 'STANDARD',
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
