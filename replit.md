# Massimo Colosimo Parrucchieri

Sito del salone, prenotazioni online e gestionale in italiano (Mottola, TA).

## Vincoli del progetto

- Conservare l'applicazione Node.js originale: non riscriverla, non convertirla in React e non ristrutturarla.
- Conservare Node.js 20, PostgreSQL 16 e la configurazione autoscale.
- Non aggiungere dati demo e non eseguire `npm run seed:demo`. Clienti e appuntamenti nascono vuoti.
- Il tenant predefinito è `colosimo-massimo` (variabile `DEFAULT_TENANT`).
- Usare solo contatti e informazioni forniti o confermati dal titolare. Operatori (Luca, Chiara, Marta), foto, logo e testi iniziali sono segnaposto da sostituire dal gestionale.

## Avvio

- `npm install`
- `npm start` esegue `node server/index.js`.
- Richiede `DATABASE_URL`, gestito dal database PostgreSQL del progetto.
- In sviluppo l'applicazione applica le proprie migrazioni (`server/migrations`). In pubblicazione (`REPLIT_DEPLOYMENT=1`) lo schema è gestito da Publish: l'avvio verifica in sola lettura le tabelle e colonne necessarie, senza ripetere le migrazioni. Non impostare `REPLIT_DATABASE_MIGRATIONS=app`.
- Al primo avvio, se il tenant manca, `server/seed.js` crea anagrafica, sede, operatori, catalogo di 31 servizi e l'accesso del titolare.
- Sito pubblico: `/`. Prenotazione: `/prenota`. Area clienti: `/area-clienti`. Gestionale: `/admin`. Stato: `/healthz`.

## Accesso al gestionale

- Accesso con la **sola password**, senza utente né email: nessun `ADMIN_EMAIL`.
- Password iniziale predefinita `promoapp` (o il Secret `ADMIN_PASSWORD` se impostato). Il titolare la cambia dal pannello; minimo 5 caratteri.
- Prima del primo accesso riuscito, la password del Secret può ripristinare quella iniziale (`server/lib/initial-admin-access.js`). Dopo, non sostituisce quella scelta dal pannello.

## Comportamenti da non alterare

- **Agenda**: un box per ogni servizio, rosso per le prenotazioni online, blu per il salone, verde per concluso/pagato. La posa è spazio sotto il box. Non cambiare la geometria temporale, i colori di origine o i pallini di categoria per motivi estetici.
- **Forzatura fuori turno** solo per Proprietario e Reception, mai sopra appuntamenti o blocchi. Ferie, pause e assenze restano sempre protette.
- **Ruoli**: Proprietario (admin e manager), Reception, Individuale, Base. Permessi sempre verificati sul server; Base vede solo l'occupazione della propria agenda, Individuale solo i propri clienti e le note tecniche, senza email né importi.
- **Cassa**: checkout laterale con righe modificabili, sconti, punti/coupon e pagamento misto. I movimenti di cassa sono append-only; i rimborsi sono registrazioni gestionali manuali e non inviano denaro. Ricevuta PDF non fiscale: nessun documento fiscale emesso.
- **Catalogo servizi**: prezzi, durate, posa, correlati, colori e abilitazioni operatori si modificano da *Servizi e listino*. Un importo mancante non significa gratuito. Un servizio che inizia durante una posa deve finire prima della ripresa del lavoro.
- **Comunicazioni automatiche** (registrazione, recupero password, conferma, modifica, annullamento, lista d'attesa, promemoria 24 h e 2 h prima) partono via Gmail del salone solo quando la casella è collegata (`GMAIL_ENABLED=true`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `PUBLIC_BASE_URL` https). Senza configurazione gli invii non partono e falliscono in modo esplicito. Non usare "Invia prova" con destinatari reali durante i test.
- **Importazione clienti da CSV**: importa tutte le righe senza completare valori né unire clienti; conserva ogni colonna originale; solo Proprietario e Responsabile.

## Test

- Test automatici: `npm test`. Quelli su database reale richiedono `TEST_DATABASE_URL` che punti a un database **di test**: la suite `test/e2e.test.js` elimina lo schema.
- Non puntare mai `TEST_DATABASE_URL` al database normale o di produzione.
- `test/no-leftovers.test.js` verifica che nel progetto non compaiano nomi o contatti di altri saloni.
