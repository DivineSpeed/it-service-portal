/**
 * cleanup.js — restores state this suite mutated on shared/persistent
 * seed accounts. Always run this last, regardless of pass/fail.
 */

import prisma from '../../../src/lib/storage/prisma.js';

export async function cleanup(ctx) {
  // GD / IT Head Dick / IT Head PGH always have a real signature by seed
  // design — put their original one back rather than leaving the throwaway
  // one this suite's SIGNATURE_REQUIRED tests had to set along the way.
  for (const key of ['gd', 'itDick', 'itPgh']) {
    const snap = ctx.signatureSnapshots[key];
    if (snap) {
      await prisma.user.update({ where: { id: snap.id }, data: { signatureImage: snap.signatureImage } });
    }
  }
  console.log('  ✓ Restored GD / IT Head Dick / IT Head PGH signatures to their pre-test values');

  await prisma.$disconnect();
}
