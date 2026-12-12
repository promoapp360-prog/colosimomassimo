# Massimo Colosimo Parrucchieri · sito, prenotazioni e gestionale

Sito pubblico con prenotazioni online e gestionale in italiano per **Massimo Colosimo Parrucchieri**, dal 1954 in Via Risorgimento 185, 74017 Mottola (TA).

Node.js 20 · PostgreSQL 16 · nessun passaggio di build · unica dipendenza di produzione per il database: `pg` (più `nodemailer` per le email).

## Indirizzi

| | |
|---|---|
| Sito pubblico | `/` |
| Prenotazione online | `/prenota` |
| Area clienti | `/area-clienti` |
| Gestionale | `/admin` |
| Stato del servizio | `/healthz` |

## Accesso al gestionale

L'accesso avviene **con la sola password**, senza nome utente né email.

- Password iniziale: `promoapp` (si può cambiare prima del primo avvio con il Secret `ADMIN_PASSWORD`).
- Dopo il primo accesso il titolare la cambia da **Cambia password** (minimo 5 caratteri).
- Con 8 tentativi errati l'account si blocca per 15 minuti.
- Prima del primo accesso riuscito, la password del Secret può ripristinare quella iniziale. Dopo il primo accesso, cambiare `ADMIN_PASSWORD` non sostituisce la password scelta dal pannello.

## Avvio

```bash
npm install
npm start          # node server/index.js, porta da PORT (predefinita 3000)
```

Richiede la variabile `DATABASE_URL` (PostgreSQL). Al primo avvio il server crea le tabelle (migrazioni) e carica i dati iniziali del salone: anagrafica, tre operatori segnaposto e il catalogo di 31 servizi. Clienti e appuntamenti nascono vuoti.

Variabili utili: vedi `.env.example` (`ADMIN_PASSWORD`, `PUBLIC_BASE_URL`, `CRON_SECRET`, credenziali email e WhatsApp). In pubblicazione lo schema è gestito dal servizio di hosting: l'avvio verifica soltanto che tabelle e colonne esistano.

### Automazioni
Promemoria, richieste di recensione e auguri vengono eseguiti ogni 5 minuti mentre il server è attivo oppure da un cron esterno ogni 10 minuti su `https://<dominio>/api/cron/tick?key=<CRON_SECRET>`.

## Cosa c'è

- **Sito pubblico** generato lato server (SEO, dati strutturati `HairSalon`): servizi donna/uomo/bambino con listino dal gestionale, chi siamo, team, galleria, mappa, contatti, privacy/cookie/condizioni, installazione come app.
- **Prenotazione online**: servizi multipli, operatore preferito o primo disponibile, solo orari liberi, lista d'attesa, link personale per spostare o annullare.
- **Gestionale**: agenda (giorno/settimana/mese, trascinamento, posa, blocchi, lista d'attesa), clienti e schede tecniche, cassa con pagamenti misti, sconti e ricevuta PDF, staff e turni, servizi e listino con prezzi per operatore, magazzino, promozioni e fedeltà, messaggi automatici, report, impostazioni.
- **Ruoli**: Proprietario, Reception, Individuale, Base. I permessi sono verificati sul server.
- **Importazione clienti** da file CSV (Impostazioni → Clienti), con anteprima e senza unire schede.

## Dati iniziali da verificare con il salone

- **Operatori**: Luca, Chiara e Marta sono segnaposto di fantasia. Si sostituiscono da *Staff*.
- **Servizi e prezzi**: catalogo standard di 31 servizi. Prezzi, durate, posa e correlati si modificano da *Servizi e listino*; alcune voci hanno importi simbolici da impostare.
- **Orari**: Martedì–Sabato 08:30–19:00 (lunedì e domenica chiuso). Da *Impostazioni → Orari*.
- **Foto, logo, recensioni, social**: il logo iniziale è un monogramma; foto del salone, galleria, post Instagram e valutazione Google si caricano da *Sito pubblico*.
- **Email**: gli invii partono solo dopo aver collegato la casella del salone (vedi `docs/INTEGRAZIONI.md`).
- **Dati legali e privacy**: testi standard da verificare con il titolare prima della pubblicazione.

## Architettura

```
server/
  index.js            server HTTP (Node.js, senza framework), sicurezza, routing
  seed.js             dati iniziali del salone
  lib/                prenotazioni, cassa, autenticazione, notifiche, catalogo servizi
  routes/             API pubbliche, gestionale, sito
  migrations/         schema SQL versionato
public/
  assets/             CSS/JS del sito e della prenotazione
  admin/              gestionale (moduli ES, nessun build)
test/                 test automatici
docs/                 integrazioni e backup
```

Multi-salone predisposto (`tenant_id` su ogni tabella); il salone predefinito è `colosimo-massimo`.

## Test

```bash
TEST_DATABASE_URL=postgres://... npm test   # ATTENZIONE: svuota il database indicato
```

Backup e integrazioni: `docs/BACKUP.md`, `docs/INTEGRAZIONI.md`.

---
Realizzato da **PromoApp** – software gestionali personalizzati.
