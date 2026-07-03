// Quick smoke test for the LDAP wrapper
// Run: node --env-file=.env src/lib/ldap.test.js

import { findUserByCin, bindDN, getUserGroups } from '../src/lib/ldap.js';

const CIN = '12345678'; // ahmed.benali
const PASSWORD_OK = 'Employee@123';
const PASSWORD_BAD = 'wrongpassword';

console.log('--- LDAP Smoke Test ---\n');

// 1. Find user by CIN
console.log(`1. findUserByCin("${CIN}")`);
const user = await findUserByCin(CIN);
console.log('   Result:', user);
console.assert(user !== null, 'Expected user to be found');
console.assert(user.uid === 'ahmed.benali', 'Expected uid ahmed.benali');

// 2. Correct password bind
console.log(`\n2. bindDN with correct password`);
try {
  await bindDN(user.dn, PASSWORD_OK);
  console.log('   Bind succeeded');
} catch (e) {
  console.error('   Bind failed', e.message);
}

// 3. Wrong password bind
console.log(`\n3. bindDN with wrong password`);
try {
  await bindDN(user.dn, PASSWORD_BAD);
  console.error('   Bind should have failed');
} catch (e) {
  console.log('   Bind correctly rejected', e.message);
}

// 4. Get groups
console.log(`\n4. getUserGroups`);
const groups = await getUserGroups(user.dn);
console.log('   Groups:', groups);
console.assert(groups.includes('Employees'), 'Expected Employees group');

console.log('\n--- Done ---');
