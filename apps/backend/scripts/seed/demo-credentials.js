/**
 * demo-credentials.js — shared username → {cin, password} map for every
 * real-API-driven seed/demo script (seed-signatures.js, seed-catalog.js,
 * seed-demo-requests.js). Transcribed from infra/ldap/seed.ldif — single
 * source so a new account only ever needs adding here once, not once per
 * script that happens to need to log in as them.
 */

export const CREDENTIALS = {
  'ahmed.benali':     { cin: '12345678', password: 'Employee@123' },
  'sana.chaabane':    { cin: '87654321', password: 'Manager@123' },
  'admin.it':         { cin: '11223344', password: 'ITAdmin@123' },
  'amira.benyoussef': { cin: '15000004', password: 'Amira@123' },
  'gd.poulina':       { cin: '15000001', password: 'Director@123' },
  'it.dick':          { cin: '15000002', password: 'ItDick@123' },
  'it.pgh':           { cin: '15000003', password: 'ItPgh@123' },
  'fedi.kammoun':     { cin: '21000001', password: 'Fedi@123' },
  'rym.belhaj':       { cin: '21000002', password: 'Rym@123' },
  'anis.chaouch':     { cin: '21000003', password: 'Anis@123' },
  'salma.trabelsi':   { cin: '21000004', password: 'Salma@123' },
  'karim.sassi':      { cin: '21000005', password: 'Karim@123' },
  'sami.cherif':      { cin: '22000001', password: 'Sami@123' },
  'nadia.ayari':      { cin: '22000002', password: 'Nadia@123' },
  'walid.krichen':    { cin: '22000003', password: 'Walid@123' },
  'ines.ghariani':    { cin: '22000004', password: 'Ines@123' },
  'youssef.malek':    { cin: '23000001', password: 'Youssef@123' },
  'sabrine.aloui':    { cin: '23000002', password: 'Sabrine@123' },
  'hamza.bouzid':     { cin: '23000003', password: 'Hamza@123' },
  'emna.sfaxi':       { cin: '23000004', password: 'Emna@123' },
  'aymen.jendoubi':   { cin: '23000005', password: 'Aymen@123' },
  'mouna.bahri':      { cin: '23000006', password: 'Mouna@123' },
  'chaker.riahi':     { cin: '23000007', password: 'Chaker@123' },
  'rania.zouari':     { cin: '23000008', password: 'Rania@123' },
  'bilel.nasri':      { cin: '23000009', password: 'Bilel@123' },
};
