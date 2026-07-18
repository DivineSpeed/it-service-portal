/**
 * Request category definitions for scripts/seed/index.js (Sprint 2).
 * Stable slugs are used as upsert keys across environments.
 */

export const REQUEST_CATEGORIES = [
  {
    id:          'cat-access',
    slug:        'access',
    name:        'Accès',
    description: 'Demandes d\'accès réseau, messagerie et connectivité.',
    sortOrder:   1,
  },
  {
    id:          'cat-engagements',
    slug:        'engagements',
    name:        'Engagements',
    description: 'Fiches d\'engagement pour équipements et usage IT.',
    sortOrder:   2,
  },
  {
    id:          'cat-resources',
    slug:        'resources',
    name:        'Ressources',
    description: 'Demandes liées aux ressources et équipements IT.',
    sortOrder:   3,
  },
];
