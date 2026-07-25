/**
 * Root Template Model — the singleton starter-template row (fixed id "root").
 */

import prisma from '../../lib/storage/prisma.js';

const ROOT_ID = 'root';

export const RootTemplateModel = {
  get: () => prisma.rootTemplate.findUnique({ where: { id: ROOT_ID } }),

  update: (content) =>
    prisma.rootTemplate.update({
      where: { id: ROOT_ID },
      data:  { content },
    }),
};
