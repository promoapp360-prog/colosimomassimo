import { h, get, put, post, formModal, modal, button, table, euro, dur, toast, invalidate } from '../lib.js';

export function servicePrice(s, staffId) {
  if (!s) return 0;
  const p = s.operator_prices?.find(p => +p.staff_id === +staffId);
  return p ? p.price_cents : s.operator_pricing_only ? (s.operator_price_staff_ids?.includes(+staffId) ? undefined : null) : s.price_cents;
}

export function servicePriceLabel(s, staffId) {
  if (!s) return '—';
  if (!staffId && !s.operator_pricing_only && s.operator_prices?.length) return 'Prezzo per operatore';
  const amount = servicePrice(s, staffId);
  if (amount !== null) return euro(amount);
  if (staffId) return 'Prezzo da impostare';
  const prices = (s.operator_prices || []).map(p => p.price_cents);
  return prices.length ? `da ${euro(Math.min(...prices))} · per operatore` : 'Prezzo da impostare';
}

export function serviceAllowedForStaff(s, staffId) {
  if (!s || !staffId) return true;
  if (!s.staff_restricted) return true;
  return (s.staff_assignments || []).some(a => +a.staff_id === +staffId);
}

export function bindProcessingForm({ form: f }) {
  const active = f.inputs.has_processing?.inp, normal = f.inputs.duration_min?.inp;
  if (!active || !normal) return;
  const fields = ['processing_start_min', 'processing_min', 'processing_after_min'];
  function update() {
    fields.forEach(name => {
      f.inputs[name].inp.closest('label').style.display = active.checked ? '' : 'none';
      f.inputs[name].inp.required = active.checked;
      f.inputs[name].inp.disabled = !active.checked;
    });
    normal.readOnly = active.checked;
    if (active.checked) normal.value = fields.reduce((sum, name) => sum + (+f.inputs[name].inp.value || 0), 0);
  }
  active.addEventListener('change', update);
  fields.forEach(name => f.inputs[name].inp.addEventListener('input', update));
  update(); f.markClean();
}

export async function operatorPrices(service, onSaved) {
  const staff = await get('/api/admin/staff');
  formModal({
    title: `Prezzi per operatore · ${service.name}`,
    values: {
      operator_pricing_only: service.operator_pricing_only,
      ...Object.fromEntries(staff.map(p => [`staff_${p.id}`, service.operator_prices?.find(v => v.staff_id === p.id)?.price_cents ?? null])),
    },
    fields: [
      { name: 'operator_pricing_only', label: 'Usa solo i prezzi per operatore: senza prezzo non prenotabile', type: 'checkbox', full: true },
      ...(service.operator_pricing_only ? [{ name: 'standard_price_euros', label: 'Prezzo standard (€), se disattivi i prezzi solo per operatore', type: 'money', full: true }] : []),
      ...staff.map(person => ({
        name: `staff_${person.id}`,
        label: `${person.name} · prezzo (€)`,
        type: 'money',
        hint: service.operator_pricing_only ? 'Vuoto = da impostare, non gratuito' : 'Vuoto = prezzo standard del servizio',
      })),
    ],
    extra: h('p', { class: 'small muted', text: 'Tutti i prezzi restano modificabili. Le modifiche valgono per nuove prenotazioni e nuove righe di cassa, non per appuntamenti già registrati.' }),
    onSave: async values => {
      await put(`/api/admin/services/${service.id}/operator-prices`, {
        operator_pricing_only: values.operator_pricing_only,
        standard_price_euros: values.standard_price_euros,
        prices: staff.map(p => ({ staff_id: p.id, price_euros: values[`staff_${p.id}`] || null })),
      });
      invalidate('services');
      await onSaved();
    },
  });
}

export async function importServiceCatalog(onSaved) {
  const plan = await get('/api/admin/service-catalog/preview');
  let confirmed = false;
  const check = h('input', { type: 'checkbox', onchange: e => { confirmed = e.target.checked; apply.disabled = !confirmed; } });
  const apply = button('Applica catalogo servizi (31 servizi)', async () => {
    if (!confirmed) return;
    const result = await post('/api/admin/service-catalog/apply', { token: plan.token, confirm: true });
    await d.close(); invalidate('services'); invalidate('categories'); invalidate('staff'); await onSaved(); toast(result.message, 'ok');
  }, 'btn primary'); apply.disabled = true;
  const d = modal({
    title: 'Anteprima catalogo servizi (31 servizi)',
    size: 'wide',
    body: h('div', { class: 'stack' },
      h('p', { text: 'Aggiorna i servizi esistenti senza duplicarli e aggiunge i mancanti con colori distinti, tempi di posa, trattamenti correlati obbligatori e abilitazioni operatori. Clienti e appuntamenti esistenti non vengono toccati.' }),
      h('p', { class: 'small', text: `Operatori: ${plan.staff.map(p => `${p.name} (${p.id ? 'presente' : 'da aggiungere'})`).join(', ')}. Orari: martedì–sabato 08:30–19:00; lunedì e domenica chiuso.` }),
      table([
        { label: 'Servizio', render: s => h('div', { class: 'row', style: { gap: '6px', alignItems: 'center' } }, h('span', { class: 'dot', style: { background: s.color } }), h('strong', { text: s.name })) },
        { label: 'Operazione', key: 'action' },
        { label: 'Prezzo', render: s => euro(s.price_cents) },
        { label: 'Lavoro', render: s => dur(s.work_min) },
        { label: 'Posa', render: s => s.processing_min ? `+${dur(s.processing_min)}` : '—' },
        { label: 'Correlato', render: s => s.mandatory || '—' },
        { label: 'Web', render: s => s.online_bookable ? 'Sì' : 'No' },
      ], plan.changes),
      h('label', { class: 'check' }, check, 'Confermo l’aggiornamento del listino di questo salone')),
    footer: [apply],
  });
}
