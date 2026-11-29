# Dalila, The Routine Coaching

Sito: https://theroutineofficial.com (Cloudflare Pages, progetto "the-routine-coaching", indirizzo di prova https://the-routine-coaching.pages.dev)

Sito one-page in HTML/CSS/JS, senza framework né build. Stessa struttura del sito di Lionel Iselin.
Il sito precedente è conservato, intatto, nella cartella `sito-precedente/` (non viene pubblicato).

## Dove si modifica cosa

| Cosa | File |
|---|---|
| Prezzi, link Revolut, numeri chiave, foto, video, episodi del podcast, WhatsApp, Instagram | `content.js` |
| Tutti i testi FR / IT / EN / ES | `i18n.js` |
| Colori, font, spazi | `style.css`, variabili in `:root` in cima al file |
| Struttura della pagina, SEO | `index.html` |
| Note legali e privacy | `mentions-legales.html`, `confidentialite.html` (FR) + traduzioni in `it/`, `en/`, `es/` |

- **Lingue**: `index.html` è la pagina francese. `it/index.html`, `en/index.html`, `es/index.html` vengono **generate** con `python3 genera-pagine.py` (lo fa anche `prepara-pubblicazione.command`). Non modificarle a mano. Un testo che manca in una lingua resta in francese.
- **Testi: un solo posto, `i18n.js`.** `genera-pagine.py` riscrive da lì anche i testi francesi dentro `index.html` (servono a Google e alle anteprime dei link). In `index.html` si cambia solo la struttura.
- Le pagine legali in `it/`, `en/`, `es/` invece sono scritte a mano: se cambi il testo francese, aggiorna anche loro.
- **Foto e video**: originali in `_originali/` (restano solo sul Mac), versioni leggere in `img/` e `video/`. Un video con `src: null` in `content.js` mostra la sua foto.
- **Contatti**: WhatsApp. Quasi tutti i bottoni aprono il questionario, che alla fine apre WhatsApp con il messaggio già scritto. I bottoni "Acheter" vanno diretti a Revolut.
- Regola dei testi: niente trattini lunghi (– o —). `genera-pagine.py` li segnala.

## Anteprima locale

```
python3 anteprima.py
```

poi apri http://localhost:8080 (ctrl+C per fermare). Supporta i video e non usa la cache.

## Pubblicare

1. Doppio clic su `prepara-pubblicazione.command` (oppure `./prepara-pubblicazione.command`): crea la cartella `da-pubblicare` con solo i file del sito.
   Aggiunge anche un numero di versione a CSS e JS (`versiona.py`), così i visitatori vedono subito gli aggiornamenti invece di una copia vecchia in memoria.
2. Nella cartella del progetto:

```
npx wrangler@4.86.0 pages deploy da-pubblicare --project-name the-routine-coaching --branch main
```

La prima volta Wrangler chiede di accedere all'account Cloudflare (`npx wrangler@4.86.0 login`).
Si usa la versione 4.86.0 perché sul Mac c'è Node 20. Il push su GitHub **non** pubblica il sito.
Per tornare a una versione precedente: Cloudflare → Workers & Pages → the-routine-coaching → Deployments → "Rollback".

## Plan gratuito e contatti (modulo → database)

Il bottone "Recevoir le PDF" apre un modulo (nome, email, dove si allena, consenso facoltativo a consigli e offerte).
Il modulo invia i dati a `functions/api/freebie.js`, che li salva nel database Cloudflare D1 **theroutine-leads**
e restituisce il PDF (`dl/weekly-glute-plan-76ab98fe.pdf`), che si scarica subito.

- **Vedere i contatti**: Cloudflare → Storage & Databases → D1 → theroutine-leads → Console, poi
  `SELECT * FROM leads ORDER BY created_at DESC;`
- **Solo chi ha accettato consigli e offerte**: `SELECT first_name, email FROM leads WHERE consent = 1;`
- **Esportare in un file**: `npx wrangler@4.86.0 d1 export theroutine-leads --remote --output contatti.sql`
- Scrivi con offerte **solo** a chi ha `consent = 1`, e cancella chi chiede di disiscriversi:
  `DELETE FROM leads WHERE email = 'indirizzo@esempio.com';`
- Cambiare il PDF: sostituisci il file in `dl/` (stesso nome) oppure cambia nome e aggiorna `PDF` in `functions/api/freebie.js`.
  Sorgente modificabile: `_originali/pdf-sorgenti/weekly-glute-plan.html`.
- Prova in locale con il database: `./prepara-pubblicazione.command`, poi `npx wrangler@4.86.0 pages dev --port 8788` e apri http://localhost:8788
  (la prima volta: `npx wrangler@4.86.0 d1 execute theroutine-leads --local --file database/schema.sql`).

## Immagini di condivisione

`img/og-image.jpg` (FR) e `img/og-image-it.jpg`, `-en`, `-es`: l'anteprima che appare quando si condivide il link (1200×630).

## Da completare

- Video per coaching e galleria (facoltativi: per ora ci sono foto)
- Indirizzo non pubblicato per scelta (si può aggiungere una domiciliazione in `mentions-legales.html` e traduzioni)
