'use strict';
/*
 * Seed iniziale del tenant Massimo Colosimo Parrucchieri (Mottola, TA).
 * Crea: anagrafica salone, sede, tre operatori segnaposto, catalogo servizi (23 voci con prezzi,
 * durate, posa, correlati e abilitazioni operatori) e l'accesso del titolare.
 * Nessun dato dimostrativo: clienti e appuntamenti nascono vuoti.
 * Operatori, orari e prezzi sono modificabili dal gestionale (Staff, Impostazioni, Servizi e listino).
 */
const db = require('./lib/db');
const log = require('./lib/log');
const auth = require('./lib/auth');
const notifications = require('./lib/notifications');
const catalog = require('./lib/service-catalog');
const TENANT_SLUG = process.env.DEFAULT_TENANT || 'colosimo-massimo';
// Password iniziale predefinita: il titolare la cambia dal gestionale al primo accesso.
const INITIAL_PASSWORD = process.env.ADMIN_PASSWORD || 'promoapp';

const SETTINGS = {
  brand: { name: 'Massimo Colosimo Parrucchieri', tagline: 'Parrucchieri dal 1954', primary: '#1c2430', accent: '#b08d57', background: '#f7f5f1',
    font_heading: 'Cormorant Garamond', font_body: 'Jost', logo_url: '' },
  contact: {
    address: 'Via Risorgimento, 185', city: 'Mottola', zip: '74017', province: 'TA', phone: '+39 331 397 0393', whatsapp: '+39 331 397 0393', email: '',
    maps_url: '', lat: null, lng: null,
    instagram: 'https://www.instagram.com/colosimomassimo/', facebook: '', tiktok: '', legal_name: '', vat: '',
  },
  hours: catalog.SALON_HOURS,
  booking: { enabled: true, slot_step_min: 15, min_notice_min: 120, max_advance_days: 60, cancel_min_hours: 24, require_approval: false, allow_staff_choice: true,
    terms: 'Puoi annullare o spostare la prenotazione online fino a 24 ore prima. Per modifiche oltre questo termine, contatta il salone.' },
  site: {
    hero_title: 'Dal 1954, il tuo stile in buone mani.',
    hero_subtitle: 'Taglio, piega, colore e trattamenti per capelli a Mottola. Scopri i servizi di Massimo Colosimo Parrucchieri e prenota il tuo appuntamento.',
    hero_image: '/assets/hero-taglio-donna.jpg',
    about_title: 'Una tradizione che continua dal 1954',
    about_text: 'Nel nostro salone a Mottola ci prendiamo cura dei tuoi capelli con taglio, piega, colore e trattamenti. Raccontaci il look che desideri: ti aiutiamo a trovare il servizio più adatto a te.\n\nDal 1954 accogliamo i nostri clienti con attenzione e professionalità, per consigliarti e dedicarci al tuo stile.',
    about_image: '/assets/salone-interno.jpg',
    show_reviews: false, show_gallery: true, show_staff: true, show_promotions: false, show_giftcards: false,
    giftcard_text: '',
    treatwell_url: '',
    google_maps_url: '', google_rating: 0, google_review_count: 0, google_rating_updated: '',
    instagram_post_1: '', instagram_post_2: '', instagram_post_3: '',
    seo_description: 'Massimo Colosimo Parrucchieri dal 1954, Via Risorgimento 185 a Mottola (TA). Piega, colore, taglio e trattamenti per capelli. Prenota online.',
  },
  notifications: { email_enabled: false, whatsapp_enabled: false, reminder_hours: 24, review_request: false, birthday: false },
};

// Operatori segnaposto (nomi di fantasia): il salone li sostituisce dal gestionale (Staff).
const TEAM = [
  ['Luca', 'Stilista'], ['Chiara', 'Hairstylist'], ['Marta', 'Hairstylist'],
];

async function run() {
  const exists = await db.one('SELECT id FROM tenants WHERE slug=$1', [TENANT_SLUG]);
  if (exists) { log.info(`Tenant ${TENANT_SLUG} già presente: seed saltato`); return exists.id; }
  return db.tx(async c => {
    const t = await c.one('INSERT INTO tenants(slug, name, settings) VALUES ($1, $2, $3) RETURNING id, slug', [TENANT_SLUG, SETTINGS.brand.name, SETTINGS]);
    await c.query(`INSERT INTO locations(tenant_id, name, address, phone, is_main) VALUES ($1, 'Massimo Colosimo Parrucchieri – Mottola', 'Via Risorgimento 185, 74017 Mottola (TA)', '+39 331 397 0393', true)`, [t.id]);
    for (const [sort, [name, role]] of TEAM.entries()) {
      await c.query(`INSERT INTO staff(tenant_id, name, role_title, color, schedule, sort) VALUES ($1,$2,$3,$4,'{}'::jsonb,$5)`,
        [t.id, name, role, SETTINGS.brand.accent, sort]);
    }
    // Catalogo servizi, correlati, abilitazioni operatori e turni
    const plan = await catalog.preview(c, t);
    await catalog.apply(c, t, plan.token);
    await c.query(`INSERT INTO users(tenant_id, username, display_name, role, password_hash) VALUES ($1, 'admin', 'Massimo Colosimo', 'admin', $2)`,
      [t.id, auth.hashPassword(INITIAL_PASSWORD)]);
    await notifications.ensureTemplates(t.id, c);
    log.info(`Seed completato: tenant ${SETTINGS.brand.name} (id ${t.id}); accesso amministratore inizializzato.`);
    return t.id;
  });
}

module.exports = { run };

if (require.main === module) {
  db.migrate().then(run).then(() => db.pool.end()).catch(e => { log.error('Seed fallito', e); process.exit(1); });
}
