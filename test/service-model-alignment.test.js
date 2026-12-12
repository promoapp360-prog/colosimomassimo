'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { randomUUID } = require('node:crypto');
const catalog = require('../server/lib/service-catalog');
const pricing = require('../server/lib/service-pricing');

test('catalogo servizi ha esattamente 31 servizi con colori RGB e tempi coerenti', () => {
  assert.equal(catalog.CATALOG.length, 31);
  const names = new Set(catalog.CATALOG.map(s => catalog.norm(s.name)));
  assert.equal(names.size, 31, 'Nessun nome duplicato nel catalogo');
  for (const s of catalog.CATALOG) {
    assert.match(s.color, /^#[0-9a-f]{6}$/i, `Colore HEX non valido per ${s.name}`);
    assert.ok(s.short_name.length >= 2 && s.short_name.length <= 4, `Sigla non valida per ${s.name}`);
    assert.ok(s.work_min >= 5 && s.work_min % 5 === 0, `Durata lavoro non valida per ${s.name}`);
    assert.ok(s.processing_min >= 0 && s.processing_min % 5 === 0, `Posa non valida per ${s.name}`);
    if (s.mandatory) assert.ok(names.has(catalog.norm(s.mandatory)), `Correlato mancante per ${s.name}: ${s.mandatory}`);
  }
  const byName = n => catalog.CATALOG.find(s => s.name === n);
  assert.equal(byName('Piega Capelli Lunghi').color, '#a1ce33');
  assert.equal(byName('Piega Capelli Corti').color, '#21b346');
  assert.equal(byName('Colore senza ammoniaca').color, '#f11a1f');
  assert.equal(byName('Taglio e piega uomo').color, '#3945e6');
});

test('timing diretto calcola durata = lavoro + posa e gestisce sanificazione e varianti', () => {
  const res = pricing.timing({ work_duration_min: 30, processing_min: 30, has_buffer: true, buffer_min: 10 });
  assert.equal(res.duration_min, 60);
  assert.equal(res.processing_start_min, 30);
  assert.equal(res.processing_min, 30);
  assert.equal(res.buffer_min, 10);

  const noPose = pricing.timing({ work_duration_min: 45, processing_min: 0, has_buffer: false, buffer_min: 15 });
  assert.equal(noPose.duration_min, 45);
  assert.equal(noPose.processing_start_min, 0);
  assert.equal(noPose.processing_min, 0);
  assert.equal(noPose.buffer_min, 0);

  const vars = pricing.normalizeVariants([{ name: 'Lunghezza XL', price_euros: '35,50', duration_min: 45, processing_min: 15 }], true);
  assert.deepEqual(vars, [{ name: 'Lunghezza XL', price_cents: 3550, duration_min: 45, processing_min: 15 }]);
  assert.deepEqual(pricing.normalizeVariants([{ name: 'Ignored', price_euros: '10', duration_min: 15 }], false), []);
});

test('scheda servizio, correlati obbligatori, abilitazioni online per operatore e modifica singola riga', {
  skip: process.env.RUN_WAITLIST_DB_TEST !== '1',
}, async () => {
  const db = require('../server/lib/db');
  const U = require('../server/lib/util');
  const B = require('../server/lib/booking');
  const { hydrate } = require('../server/lib/tenant');
  const { Router } = require('../server/lib/http');
  const client = await db.pool.connect();
  const original = { query: db.query, one: db.one, many: db.many, tx: db.tx };
  const q = {
    query: (s, p) => client.query(s, p),
    one: async (s, p) => (await client.query(s, p)).rows[0] || null,
    many: async (s, p) => (await client.query(s, p)).rows,
  };
  let serial = 0;
  await client.query('BEGIN');
  try {
    Object.assign(db, q, {
      tx: async fn => {
        const sp = `align_test_${++serial}`;
        await q.query(`SAVEPOINT ${sp}`);
        try {
          const r = await fn(q);
          await q.query(`RELEASE SAVEPOINT ${sp}`);
          return r;
        } catch (e) {
          await q.query(`ROLLBACK TO SAVEPOINT ${sp}`);
          await q.query(`RELEASE SAVEPOINT ${sp}`);
          throw e;
        }
      },
    });
    const tenant = hydrate(await q.one(
      'INSERT INTO tenants(slug,name,settings) VALUES($1,$2,$3) RETURNING *',
      [`align-test-${randomUUID()}`, 'Verifica catalogo', { hours: catalog.SALON_HOURS, booking: { enabled: true, slot_step_min: 15, min_notice_min: 0, max_advance_days: 90 } }]
    ));
    const plan = await catalog.preview(q, tenant);
    const applied = await db.tx(c => catalog.apply(c, tenant, plan.token));
    assert.equal(applied.created, 31);

    const router = new Router();
    require('../server/routes/admin-core')(router);
    require('../server/routes/admin-agenda')(router);
    require('../server/routes/public-api')(router);
    const req = async (method, path, body, user = { id: null, role: 'admin', username: 'owner' }, query = {}) => {
      const m = router.match(method, path);
      const r = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
      Object.assign(r, { tenant, user, params: m.params, query, ip: '127.0.0.1', headers: {} });
      return m.handlers[0](r, {});
    };

    const allSvcs = await req('GET', '/api/admin/r/services');
    const staff = await req('GET', '/api/admin/staff');
    const byName = n => allSvcs.find(s => catalog.norm(s.name) === catalog.norm(n));
    const staffByName = n => staff.find(s => catalog.norm(s.name) === catalog.norm(n));

    // 1. Verifica abilitazione online vs salone: Colore senza ammoniaca -> tutti in salone, online solo Chiara/Marta (non Luca)
    const colore = byName('Colore senza ammoniaca');
    const luca = staffByName('Luca');
    const chiara = staffByName('Chiara');
    const rasatura = byName('Rasatura Barba');

    const candsSalone = await B.staffCandidates(q, tenant.id, [colore], null, { publicMode: false });
    assert.equal(candsSalone.length, 3);
    const candsOnline = await B.staffCandidates(q, tenant.id, [colore], null, { publicMode: true });
    assert.equal(candsOnline.length, 2);
    assert.ok(!candsOnline.some(s => s.id === luca.id));

    // 2. Servizio riservato a un solo operatore (Rasatura Barba) -> solo Luca
    const candsRasatura = await B.staffCandidates(q, tenant.id, [rasatura], null, { publicMode: false });
    assert.deepEqual(candsRasatura.map(c => c.id), [luca.id]);

    // 3. Correlato obbligatorio presente sul catalogo pubblico e admin
    const piegaLunga = byName('Piega Capelli Lunghi');
    assert.deepEqual(colore.mandatory_service_ids, [piegaLunga.id]);
    const pubCat = await req('GET', '/api/public/catalog', null, null);
    const pubColore = pubCat.services.find(s => s.id === colore.id);
    assert.deepEqual(pubColore.mandatory_service_ids, [piegaLunga.id]);

    // 4. Modifica singola riga servizio in un appuntamento (durata e operatore)
    // Scegliamo un martedì futuro
    let date = U.addDays(U.todayLocal(), 7);
    while (U.weekdayOf(date) === 0 || U.weekdayOf(date) === 1) date = U.addDays(date, 1);

    const created = await B.createAppointment({
      tenant, date, time: '10:00', staffId: chiara.id,
      serviceRows: [
        { service_id: colore.id, staff_id: chiara.id, time: '10:00', duration_min: 60 },
        { service_id: piegaLunga.id, staff_id: luca.id, time: '11:00', duration_min: 45 },
      ],
      client: q,
    });
    const detail = await req('GET', `/api/admin/appointments/${created.id}`);
    assert.equal(detail.services.length, 2);
    assert.equal(detail.services[0].color, colore.color);
    const secondItem = detail.services[1];
    const updated = await req('PATCH', `/api/admin/appointments/${created.id}/services/${secondItem.id}`, {
      duration_min: 60, staff_id: chiara.id, version: detail.version,
    });
    const modItem = updated.services.find(x => x.id === secondItem.id);
    assert.equal(modItem.staff_id, chiara.id);
    assert.equal(Math.round((new Date(modItem.ends_at) - new Date(modItem.starts_at)) / 60000), 60);
  } finally {
    Object.assign(db, original);
    await client.query('ROLLBACK');
    client.release();
    await db.pool.end();
  }
});
