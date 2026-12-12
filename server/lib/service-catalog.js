'use strict';
const H = require('./http'), U = require('./util');

const ALL_STAFF = ['Luca', 'Chiara', 'Marta'];
const SALON_HOURS = {
  '0': [],
  '1': [],
  '2': [['08:30', '19:00']],
  '3': [['08:30', '19:00']],
  '4': [['08:30', '19:00']],
  '5': [['08:30', '19:00']],
  '6': [['08:30', '19:00']],
};

// Aperture straordinarie del salone (prevalgono sull'orario ordinario): si gestiscono da Impostazioni → Orari.
const SPECIAL_OPENINGS = [];

// Turni settimanali per operatore (0=Dom, 1=Lun, ..., 6=Sab): modificabili da Staff.
const WORK_WEEK = { '0': [], '1': [], '2': [['08:30', '19:00']], '3': [['08:30', '19:00']], '4': [['08:30', '19:00']], '5': [['08:30', '19:00']], '6': [['08:30', '19:00']] };
const STAFF_SCHEDULES = { Luca: WORK_WEEK, Chiara: WORK_WEEK, Marta: WORK_WEEK };

// Nessuna assenza precompilata: si inseriscono da Staff → Assenze.
const KNOWN_ABSENCES = [];

// 31 servizi del catalogo standard, con prezzi, durate, posa, correlati e colori modificabili dal gestionale.
// Scelta veloce (quick_pick): Arpège, Colore senza ammoniaca, Riflessante, Riflessante Uomo,
// Balayage, Piega Capelli Corti, Piega Capelli Lunghi, Trattamento Relax, Taglio Donna.
const CATALOG = [
  // ACCONCIATURA
  { category: 'Acconciatura', name: 'Acconciatura', short_name: 'ACC', color: '#d1add4', price_cents: 3000, work_min: 30, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },
  { category: 'Acconciatura', name: 'Acconciatura Sposa', short_name: 'ACS', color: '#e75ca2', price_cents: 25000, work_min: 105, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca', 'Chiara'], online_staff: [], quick_pick: false },
  { category: 'Acconciatura', name: 'Acconciatura Sposa + 1 prova', short_name: 'ASP', color: '#9e76b2', price_cents: 100, work_min: 60, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca'], online_staff: [], quick_pick: false },

  // BARBA
  { category: 'Barba', name: 'Rasatura Barba', short_name: 'BRB', color: '#3945e6', price_cents: 500, work_min: 15, processing_min: 0, mandatory: null, gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },

  // COLORE
  { category: 'Colore', name: 'Arpège', short_name: 'ARP', color: '#f7cd09', price_cents: 7000, work_min: 60, processing_min: 30, mandatory: 'Piega Capelli Lunghi', gender: 'donna', audience: 'donna', online_bookable: true, staff: ['Luca'], online_staff: [], quick_pick: true },
  { category: 'Colore', name: 'Colore senza ammoniaca', short_name: 'CSA', color: '#f11a1f', price_cents: 2600, work_min: 30, processing_min: 30, mandatory: 'Piega Capelli Lunghi', gender: 'donna', audience: 'donna', online_bookable: true, staff: ALL_STAFF, online_staff: ['Chiara', 'Marta'], quick_pick: true },
  { category: 'Colore', name: 'Colore vegano', short_name: 'CVE', color: '#a1ce33', price_cents: 3000, work_min: 30, processing_min: 30, mandatory: 'Piega Capelli Lunghi', gender: 'unisex', audience: 'donna', online_bookable: false, staff: ALL_STAFF, online_staff: ['Chiara', 'Marta'], quick_pick: false },
  { category: 'Colore', name: 'Riflessante', short_name: 'RIF', color: '#e1be40', price_cents: 2000, work_min: 30, processing_min: 15, mandatory: 'Piega Capelli Lunghi', gender: 'donna', audience: 'donna', online_bookable: true, staff: ALL_STAFF, online_staff: ['Chiara', 'Marta'], quick_pick: true },
  { category: 'Colore', name: 'Riflessante Uomo', short_name: 'RFU', color: '#f11a1f', price_cents: 2000, work_min: 15, processing_min: 15, mandatory: 'Piega Uomo', gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: true },

  // COLPI DI SOLE
  { category: 'Colpi di Sole', name: 'Balayage', short_name: 'BAL', color: '#f7cd09', price_cents: 6000, work_min: 60, processing_min: 15, mandatory: 'Riflessante', gender: 'donna', audience: 'donna', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: true },
  { category: 'Colpi di Sole', name: 'Decolorazione', short_name: 'DEC', color: '#21b346', price_cents: 2500, work_min: 30, processing_min: 45, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca', 'Chiara', 'Marta'], online_staff: ['Marta'], quick_pick: false },

  // EXTENSION CAPELLI
  { category: 'Extension Capelli', name: 'Extension', short_name: 'EXT', color: '#ff8c42', price_cents: 350, work_min: 120, processing_min: 0, mandatory: null, gender: 'donna', audience: 'donna', online_bookable: false, staff: ['Luca', 'Chiara'], online_staff: [], quick_pick: false },

  // PERMANENTE
  { category: 'Permanente', name: 'Ondulazione', short_name: 'OND', color: '#f6f6f7', price_cents: 3500, work_min: 30, processing_min: 45, mandatory: 'Piega Capelli Corti', gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca', 'Chiara'], online_staff: ['Luca'], quick_pick: false },

  // PIEGA
  { category: 'Piega', name: 'Piega bambina', short_name: 'PGB', color: '#9dcf86', price_cents: 1000, work_min: 30, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'bambino', online_bookable: true, staff: ['Chiara', 'Marta'], online_staff: ['Chiara', 'Marta'], quick_pick: false },
  { category: 'Piega', name: 'Piega Capelli Corti', short_name: 'PC', color: '#21b346', price_cents: 1200, work_min: 30, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: true, staff: ALL_STAFF, online_staff: ['Chiara', 'Marta'], quick_pick: true },
  { category: 'Piega', name: 'Piega Capelli Lunghi', short_name: 'PL', color: '#a1ce33', price_cents: 1400, work_min: 45, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: true, staff: ALL_STAFF, online_staff: ['Chiara', 'Marta'], quick_pick: true },
  { category: 'Piega', name: 'Piega Uomo', short_name: 'PU', color: '#3945e6', price_cents: 1000, work_min: 30, processing_min: 0, mandatory: null, gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },
  { category: 'Piega', name: 'Stiratura Brasiliana Uomo', short_name: 'SBU', color: '#0c0249', price_cents: 100, work_min: 45, processing_min: 0, mandatory: 'Piega Uomo', gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },

  // STIRATURA CAPELLI
  { category: 'Stiratura Capelli', name: 'Trattamento Relax', short_name: 'RLX', color: '#499ed3', price_cents: 3500, work_min: 30, processing_min: 30, mandatory: 'Piega Capelli Lunghi', gender: 'unisex', audience: 'donna', online_bookable: false, staff: ['Luca', 'Marta'], online_staff: [], quick_pick: true },

  // TAGLIO
  { category: 'Taglio', name: 'Taglio Donna', short_name: 'TD', color: '#e75ca2', price_cents: 1200, work_min: 30, processing_min: 0, mandatory: 'Piega Capelli Lunghi', gender: 'donna', audience: 'donna', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: true },

  // TAGLIO BAMBINI E TEENAGER
  { category: 'Taglio Bambini e Teenager', name: 'Taglio bambina', short_name: 'TGB', color: '#00b4d8', price_cents: 1700, work_min: 30, processing_min: 0, mandatory: 'Piega bambina', gender: 'donna', audience: 'bambino', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: false },
  { category: 'Taglio Bambini e Teenager', name: 'Taglio Bimbo', short_name: 'TGM', color: '#499ed3', price_cents: 1000, work_min: 30, processing_min: 0, mandatory: null, gender: 'uomo', audience: 'bambino', online_bookable: false, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },
  { category: 'Taglio Bambini e Teenager', name: 'Taglio bimbo con Shampoo (comprensivo di piega)', aliases: ['Taglio bimbo con Shampoo'], short_name: 'TBS', color: '#499ed3', price_cents: 1500, work_min: 45, processing_min: 0, mandatory: null, gender: 'uomo', audience: 'bambino', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: false },

  // TAGLIO UOMO
  { category: 'Taglio Uomo', name: 'Taglio e piega uomo', short_name: 'TPU', color: '#3945e6', price_cents: 1700, work_min: 45, processing_min: 0, mandatory: null, gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },
  { category: 'Taglio Uomo', name: 'Taglio Uomo', short_name: 'TU', color: '#499ed3', price_cents: 1000, work_min: 30, processing_min: 0, mandatory: 'Piega Uomo', gender: 'uomo', audience: 'uomo', online_bookable: true, staff: ['Luca'], online_staff: ['Luca'], quick_pick: false },

  // TRATTAMENTI PER CUTE E CAPELLO
  { category: 'Trattamenti per cute e capello', name: 'Keratina', short_name: 'KER', color: '#f6f6f7', price_cents: 100, work_min: 45, processing_min: 30, mandatory: null, gender: 'donna', audience: 'donna', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: false },
  { category: 'Trattamenti per cute e capello', name: 'Maschera per Capelli', short_name: 'MSC', color: '#499ed3', price_cents: 300, work_min: 15, processing_min: 0, mandatory: null, gender: 'unisex', audience: 'donna', online_bookable: true, staff: ['Chiara', 'Marta'], online_staff: ['Chiara', 'Marta'], quick_pick: false },
  { category: 'Trattamenti per cute e capello', name: 'Trattamento di keratina e piega corta', short_name: 'KPC', color: '#0c0249', price_cents: 8000, work_min: 90, processing_min: 0, mandatory: 'Piega Capelli Corti', gender: 'unisex', audience: 'donna', online_bookable: true, staff: ['Luca', 'Chiara'], online_staff: ['Luca', 'Chiara'], quick_pick: false },
  { category: 'Trattamenti per cute e capello', name: 'Trattamento di keratina e piega media', short_name: 'KPM', color: '#0c0249', price_cents: 13000, work_min: 120, processing_min: 0, mandatory: 'Piega Capelli Lunghi', gender: 'unisex', audience: 'donna', online_bookable: true, staff: ['Luca', 'Chiara', 'Marta'], online_staff: ['Luca', 'Chiara', 'Marta'], quick_pick: false },
  { category: 'Trattamenti per cute e capello', name: 'Trattamento Repair', short_name: 'REP', color: '#499ed3', price_cents: 2500, work_min: 30, processing_min: 30, mandatory: 'Piega Capelli Lunghi', gender: 'donna', audience: 'donna', online_bookable: true, staff: ALL_STAFF, online_staff: ALL_STAFF, quick_pick: false },
  { category: 'Trattamenti per cute e capello', name: 'Trattamento Scrub Capelli', short_name: 'SCR', color: '#c40263', price_cents: 1000, work_min: 30, processing_min: 0, mandatory: 'Piega Capelli Lunghi', gender: 'unisex', audience: 'donna', online_bookable: true, staff: ['Chiara', 'Marta'], online_staff: ['Chiara', 'Marta'], quick_pick: false },
];

const norm = s => String(s).normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('it-IT');

function matchService(services, item) {
  const targets = [item.name, ...(item.aliases || [])].map(norm);
  return services.filter(s => targets.includes(norm(s.name)));
}

async function preview(q, tenant) {
  const services = await q.many('SELECT * FROM services WHERE tenant_id=$1 ORDER BY id', [tenant.id]);
  const staff = await q.many('SELECT id,name,active,schedule FROM staff WHERE tenant_id=$1 ORDER BY id', [tenant.id]);
  const categories = await q.many('SELECT id,name,audience FROM service_categories WHERE tenant_id=$1 ORDER BY id', [tenant.id]);
  const prices = await q.many('SELECT service_id,staff_id,price_cents FROM service_operator_prices WHERE tenant_id=$1 ORDER BY service_id,staff_id', [tenant.id]);
  const links = await q.many('SELECT ss.staff_id,ss.service_id,ss.online_bookable FROM staff_services ss JOIN services s ON s.id=ss.service_id WHERE s.tenant_id=$1 ORDER BY ss.service_id,ss.staff_id', [tenant.id]);
  const mandatory = await q.many('SELECT mr.service_id,mr.required_service_id FROM service_mandatory_relations mr JOIN services s ON s.id=mr.service_id WHERE s.tenant_id=$1 ORDER BY mr.service_id,mr.required_service_id', [tenant.id]);

  const changes = CATALOG.map(item => {
    const matches = matchService(services, item);
    if (matches.length > 1) throw H.conflict(`Esistono più servizi chiamati ${item.name}. Nessuno sarà unito automaticamente.`);
    const old = matches[0];
    const duration_min = item.work_min + item.processing_min;
    return {
      ...item,
      duration_min,
      processing_start_min: item.processing_min > 0 ? item.work_min : 0,
      id: old?.id || null,
      action: old ? 'aggiorna' : 'aggiungi',
      old_price_cents: old?.price_cents,
      old_duration_min: old?.duration_min,
      existing_processing: old?.processing_min || 0,
    };
  });

  for (const name of ALL_STAFF) {
    if (staff.filter(s => norm(s.name) === norm(name)).length > 1) {
      throw H.conflict(`Più operatori hanno nome ${name}: verifica prima le schede.`);
    }
  }

  const state = {
    services: services.map(s => [s.id, s.name, s.price_cents, s.duration_min, s.processing_start_min, s.processing_min, s.short_name, s.color, s.gender, s.online_bookable, s.quick_pick, s.staff_restricted]),
    staff, categories, prices, links, mandatory,
  };
  return {
    changes,
    staff: ALL_STAFF.map(name => ({ name, id: staff.find(s => norm(s.name) === norm(name))?.id || null })),
    hours: SALON_HOURS,
    special_openings: SPECIAL_OPENINGS,
    token: U.sha256(JSON.stringify(state)),
  };
}

async function apply(q, tenant, token) {
  await q.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`service-catalog:${tenant.id}`]);
  await q.query('SELECT id FROM services WHERE tenant_id=$1 ORDER BY id FOR UPDATE', [tenant.id]);
  const plan = await preview(q, tenant);
  if (token !== plan.token) throw H.conflict('Il catalogo è cambiato. Riapri l’anteprima prima di applicarlo.');

  const categories = await q.many('SELECT * FROM service_categories WHERE tenant_id=$1 ORDER BY id', [tenant.id]);
  const staff = plan.staff.slice();
  for (const person of staff) {
    if (!person.id) {
      person.id = (await q.one('INSERT INTO staff(tenant_id,name) VALUES($1,$2) RETURNING id', [tenant.id, person.name])).id;
    }
    if (STAFF_SCHEDULES[person.name]) {
      await q.query('UPDATE staff SET schedule=$3::jsonb WHERE tenant_id=$1 AND id=$2', [tenant.id, person.id, JSON.stringify(STAFF_SCHEDULES[person.name])]);
    }
  }
  const staffByName = new Map(staff.map(p => [norm(p.name), p.id]));

  const ensureCategory = async (catName, audience) => {
    let cat = categories.find(c => norm(c.name) === norm(catName) && c.audience === audience);
    if (!cat) {
      cat = await q.one('INSERT INTO service_categories(tenant_id,name,audience) VALUES($1,$2,$3) RETURNING *', [tenant.id, catName, audience]);
      categories.push(cat);
    }
    return cat.id;
  };

  let created = 0, updated = 0;
  const serviceIdByName = new Map();

  for (const [sortIdx, change] of plan.changes.entries()) {
    const catId = await ensureCategory(change.category, change.audience);
    if (change.id) {
      await require('./service-timings').preserveLegacy(q, tenant.id, change.id);
      await q.query(
        `UPDATE services
            SET name=$3, category_id=$4, audience=$5, gender=$6, short_name=$7, color=$8,
                price_cents=$9, duration_min=$10, processing_start_min=$11, processing_min=$12,
                online_bookable=$13, quick_pick=$14, staff_restricted=true, operator_pricing_only=false, active=true, sort=$15
          WHERE tenant_id=$1 AND id=$2`,
        [tenant.id, change.id, change.name, catId, change.audience, change.gender, change.short_name, change.color,
          change.price_cents, change.duration_min, change.processing_start_min, change.processing_min,
          change.online_bookable, change.quick_pick, sortIdx * 10]
      );
      updated++;
    } else {
      change.id = (await q.one(
        `INSERT INTO services(tenant_id,category_id,audience,gender,name,short_name,color,price_cents,duration_min,processing_start_min,processing_min,online_bookable,quick_pick,staff_restricted,operator_pricing_only,active,sort)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,false,true,$14) RETURNING id`,
        [tenant.id, catId, change.audience, change.gender, change.name, change.short_name, change.color,
          change.price_cents, change.duration_min, change.processing_start_min, change.processing_min,
          change.online_bookable, change.quick_pick, sortIdx * 10]
      )).id;
      created++;
    }
    serviceIdByName.set(norm(change.name), change.id);
  }

  // Disattiva (senza cancellare) i vecchi servizi fuori dai 31
  const activeIds = [...serviceIdByName.values()];
  if (activeIds.length) {
    await q.query(
      'UPDATE services SET active=false, online_bookable=false WHERE tenant_id=$1 AND NOT (id = ANY($2::int[]))',
      [tenant.id, activeIds]
    );
  }

  for (const change of plan.changes) {
    await q.query('DELETE FROM staff_services WHERE service_id=$1', [change.id]);
    const onlineSet = new Set(change.online_staff.map(norm));
    for (const sName of change.staff) {
      const sid = staffByName.get(norm(sName));
      if (!sid) continue;
      await q.query(
        'INSERT INTO staff_services(staff_id,service_id,online_bookable) VALUES($1,$2,$3) ON CONFLICT(staff_id,service_id) DO UPDATE SET online_bookable=EXCLUDED.online_bookable',
        [sid, change.id, onlineSet.has(norm(sName))]
      );
    }

    await q.query('DELETE FROM service_mandatory_relations WHERE service_id=$1', [change.id]);
    if (change.mandatory) {
      const reqId = serviceIdByName.get(norm(change.mandatory));
      if (reqId && reqId !== change.id) {
        await q.query(
          'INSERT INTO service_mandatory_relations(service_id,required_service_id,sort) VALUES($1,$2,0) ON CONFLICT DO NOTHING',
          [change.id, reqId]
        );
      }
    }
  }

  // Orari ordinari e aperture straordinarie (merge idempotente per data)
  const curRow = await q.one('SELECT settings FROM tenants WHERE id=$1', [tenant.id]);
  const curSpecials = Array.isArray(curRow?.settings?.special_openings) ? curRow.settings.special_openings : [];
  const byDate = new Map(curSpecials.map(x => [x.date, x]));
  for (const sp of SPECIAL_OPENINGS) byDate.set(sp.date, sp);
  const mergedSpecials = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  await q.query(
    `UPDATE tenants
        SET settings = jsonb_set(jsonb_set(COALESCE(settings, '{}'::jsonb), '{hours}', $2::jsonb, true), '{special_openings}', $3::jsonb, true)
      WHERE id=$1`,
    [tenant.id, JSON.stringify(SALON_HOURS), JSON.stringify(mergedSpecials)]
  );

  // Assenze note (inserite solo se non già presenti)
  let absencesAdded = 0;
  for (const ab of KNOWN_ABSENCES) {
    const sid = staffByName.get(norm(ab.staff));
    if (!sid) continue;
    const [sd, st] = ab.starts.split('T');
    const [ed, et] = ab.ends.split('T');
    const startsAt = U.localToUtc(sd, st);
    const endsAt = U.localToUtc(ed, et);
    const exists = await q.one(
      'SELECT id FROM absences WHERE tenant_id=$1 AND staff_id=$2 AND starts_at=$3 AND ends_at=$4',
      [tenant.id, sid, startsAt, endsAt]
    );
    if (!exists) {
      await q.query(
        'INSERT INTO absences(tenant_id,staff_id,kind,starts_at,ends_at,reason) VALUES($1,$2,$3,$4,$5,$6)',
        [tenant.id, sid, ab.kind, startsAt, endsAt, ab.reason]
      );
      absencesAdded++;
    }
  }

  return {
    created,
    updated,
    absences_added: absencesAdded,
    total: plan.changes.length,
    message: `Catalogo servizi applicato (${created} aggiunti, ${updated} aggiornati, totale ${plan.changes.length}) con turni, aperture straordinarie e assenze note. Clienti e appuntamenti esistenti invariati.`,
  };
}

module.exports = { rows: CATALOG, CATALOG, SALON_HOURS, SPECIAL_OPENINGS, STAFF_SCHEDULES, KNOWN_ABSENCES, ALL_STAFF, norm, preview, apply };
