'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

function replaceModule(path, exports) {
  const id = require.resolve(path);
  const previous = require.cache[id];
  require.cache[id] = { id, filename: id, loaded: true, exports };
  return () => { if (previous) require.cache[id] = previous; else delete require.cache[id]; };
}

test('il seed crea solo anagrafica, operatori segnaposto e accesso, senza dati dimostrativi', async () => {
  const queries = [];
  let id = 1;
  const client = {
    one: async (sql, params) => { queries.push({ sql, params }); return { id: id++, slug: 'colosimo-massimo' }; },
    query: async (sql, params) => { queries.push({ sql, params }); },
  };
  const realCatalog = require('../server/lib/service-catalog');
  const restores = [
    replaceModule('../server/lib/db', { one: async () => null, tx: fn => fn(client) }),
    replaceModule('../server/lib/auth', { hashPassword: p => `isolated-hash:${p}` }),
    replaceModule('../server/lib/notifications', { ensureTemplates: async () => {} }),
    replaceModule('../server/lib/log', { info: () => {} }),
    replaceModule('../server/lib/service-catalog', { ...realCatalog, preview: async () => ({ token: 't' }), apply: async () => ({ created: 23 }) }),
  ];
  const oldPassword = process.env.ADMIN_PASSWORD;
  const oldTenant = process.env.DEFAULT_TENANT;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.DEFAULT_TENANT;
  const seedId = require.resolve('../server/seed');
  delete require.cache[seedId];
  try {
    await require('../server/seed').run();
    const tenant = queries.find(q => q.sql.startsWith('INSERT INTO tenants'));
    assert.equal(tenant.params[0], 'colosimo-massimo');
    assert.equal(tenant.params[1], 'Massimo Colosimo Parrucchieri');
    const settings = tenant.params[2];
    assert.equal(settings.contact.address, 'Via Risorgimento, 185');
    assert.equal(settings.contact.city, 'Mottola');
    assert.equal(settings.contact.province, 'TA');
    assert.equal(settings.contact.phone, '+39 331 397 0393');
    assert.equal(settings.contact.whatsapp, '+39 331 397 0393');
    assert.equal(settings.contact.instagram, 'https://www.instagram.com/colosimomassimo/');
    assert.equal(settings.brand.tagline, 'Parrucchieri dal 1954');
    assert.deepEqual(settings.hours[0], []);
    for (const day of [2, 3, 4, 5, 6]) assert.deepEqual(settings.hours[day], [['08:30', '19:00']]);
    assert.equal(settings.site.hero_image, '/assets/hero-taglio-donna.jpg');
    assert.equal(settings.site.google_rating, 0);
    assert.equal(settings.site.instagram_post_1, '');
    assert.deepEqual(queries.filter(q => q.sql.includes('INSERT INTO staff')).map(q => q.params[1]), ['Luca', 'Chiara', 'Marta']);
    // accesso con la sola password iniziale predefinita
    const user = queries.find(q => q.sql.includes('INSERT INTO users'));
    assert.equal(user.params[1], 'isolated-hash:promoapp');
    assert.ok(!queries.some(q => /INSERT INTO (customers|appointments|sales|reviews|gallery)\b/.test(q.sql)));
    assert.ok(!queries.some(q => /DELETE|TRUNCATE/.test(q.sql)));
  } finally {
    delete require.cache[seedId];
    restores.reverse().forEach(restore => restore());
    if (oldPassword === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = oldPassword;
    if (oldTenant === undefined) delete process.env.DEFAULT_TENANT; else process.env.DEFAULT_TENANT = oldTenant;
  }
});

test('il catalogo servizi ha 23 voci, tre operatori e nessuna data o assenza precompilata', () => {
  const catalog = require('../server/lib/service-catalog');
  assert.equal(catalog.CATALOG.length, 23);
  assert.deepEqual(catalog.ALL_STAFF, ['Luca', 'Chiara', 'Marta']);
  assert.deepEqual(catalog.SPECIAL_OPENINGS, []);
  assert.deepEqual(catalog.KNOWN_ABSENCES, []);
  for (const s of catalog.CATALOG) assert.ok(s.staff.length > 0, `Nessun operatore per ${s.name}`);
});
