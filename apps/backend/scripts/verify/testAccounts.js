/**
 * testAccounts.js — disposable, DB-only user accounts for verify tests that
 * need to mutate a role/assignment destructively.
 *
 * Using a real, shared seed/demo account (e.g. admin.it) for a destructive
 * test is risky: a forced role downgrade's cascade unassigns EVERY request
 * currently assigned to that person, not just the one test fixture — so it
 * can silently strip real demo/manual-test data assigned to that account at
 * the moment the test happens to run. A throwaway account created here has
 * no real-world assignments to lose, and cleanup is just deleting the row —
 * no need to snapshot-and-restore anything real.
 *
 * DB-only, never LDAP-backed — these accounts are only ever acted upon via
 * an admin's cookie (assign/downgrade), never logged into themselves. A test
 * that needs to verify LDAP-login behavior (e.g. role persisting across a
 * fresh login) still needs a real, LDAP-backed seed account and can't use
 * this helper.
 */

let counter = 0;

export async function createThrowawayUser(prisma, {
  role = ['IT_ADMINISTRATOR'],
  jobTitle = 'IT Administrator',
  subsidiary = null,
  site = null,
} = {}) {
  counter += 1;
  const suffix = `${Date.now()}${counter}`;
  return prisma.user.create({
    data: {
      cin:      `9${suffix}`.slice(0, 20),
      username: `verify-throwaway-${suffix}`,
      fullName: `Verify Throwaway ${suffix}`,
      email:    `verify-throwaway-${suffix}@example.test`,
      role,
      jobTitle,
      subsidiary,
      site,
      isActive: true,
    },
    select: { id: true, username: true },
  });
}

/** Best-effort — swallows errors so a failed earlier assertion in the same
 * test can't also mask a cleanup failure. */
export async function deleteThrowawayUser(prisma, userId) {
  if (!userId) return;
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
}
