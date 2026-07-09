import { Client } from 'ldapts';

// ─── Factory ─────────────────────────────────────────────────────────────────
// Each function creates its own client and closes it when done.
// This keeps connections stateless and avoids leaked sockets.

function createClient() {
  return new Client({
    url: process.env.LDAP_URL,
    timeout: 5000,
    connectTimeout: 5000,
  });
}

// ─── findUserByCin ────────────────────────────────────────────────────────────
/**
 * Admin-binds to LDAP, searches for a user by their CIN (employeeNumber).
 * Returns a user object if found, null if no entry matches.
 */
export async function findUserByCin(cin) {
  const client = createClient();
  try {
    await client.bind(process.env.LDAP_ADMIN_DN, process.env.LDAP_ADMIN_PASSWORD);

    const { searchEntries } = await client.search(process.env.LDAP_USERS_DN, {
      filter: `(employeeNumber=${cin})`,
      attributes: [
        'dn', 'uid', 'cn', 'mail', 'title', 'departmentNumber',
        'ou', 'physicalDeliveryOfficeName', 'employeeNumber', 'manager',
      ],
    });

    if (!searchEntries.length) return null;

    const e = searchEntries[0];
    return {
      dn:         e.dn,
      uid:        String(e.uid         || ''),
      fullName:   String(e.cn          || ''),
      email:      String(e.mail        || ''),
      jobTitle:   String(e.title       || ''),
      department: String(e.departmentNumber || ''),
      subsidiary: String(e.ou          || ''),
      site:       String(e.physicalDeliveryOfficeName || ''),
      cin:        String(e.employeeNumber   || cin),
      managerDN:  e.manager ? String(e.manager) : null,
    };
  } finally {
    await client.unbind();
  }
}

// ─── bindDN ───────────────────────────────────────────────────────────────────
/**
 * Authenticates a user by binding with their full DN and entered password.
 * Throws if authentication fails (wrong password / account locked).
 */
export async function bindDN(dn, password) {
  const client = createClient();
  try {
    await client.bind(dn, password);
  } finally {
    await client.unbind();
  }
}

// ─── getUserGroups ────────────────────────────────────────────────────────────
/**
 * Returns the CN names of all groups a user belongs to.
 * e.g. ['Employees'] or ['Managers'] or ['ITAdmins']
 */
export async function getUserGroups(userDN) {
  const client = createClient();
  try {
    await client.bind(process.env.LDAP_ADMIN_DN, process.env.LDAP_ADMIN_PASSWORD);

    const { searchEntries } = await client.search(process.env.LDAP_GROUPS_DN, {
      filter: `(member=${userDN})`,
      attributes: ['cn'],
    });

    return searchEntries.map((e) => String(e.cn));
  } finally {
    await client.unbind();
  }
}
