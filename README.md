# Dalila, The Routine Coaching

Sito: https://theroutineofficial.com (Cloudflare Pages, progetto "the-routine-coaching", indirizzo di prova https://the-routine-coaching.pages.dev)

Sito one-page in HTML/CSS/JS, senza framework né build. Stessa struttura del sito di Lionel Iselin.
Il sito precedente è conservato, intatto, nella cartella `sito-precedente/` (non viene pubblicato).

## Dove si modifica cosa

| Cosa | File |
|---|---|
| Prezzi, link Revolut, numeri chiave, foto, video, WhatsApp, Instagram | `content.js` |
| Tutti i testi FR / IT / EN / ES | `i18n.js` |
| Colori, font, spazi | `style.css`, variabili in `:root` in cima al file |
| Struttura della pagina, SEO | `index.html` |
| Note legali e privacy | `mentions-legales.html`, `confidentialite.html` (FR) + traduzioni in `it/`, `en/`, `es/` |

- **Lingue**: `index.html` è la pagina francese. `it/index.html`, `en/index.html`, `es/index.html` vengono **generate** con `python3 genera-pagine.py` (lo fa anche `prepara-pubblicazione.command`). Non modificarle a mano. Un testo che manca in una lingua resta in francese.
- I testi francesi sono scritti anche in `index.html` (per Google e per le anteprime dei link). Se cambi un testo in `i18n.js`, aggiornalo anche lì.
- Le pagine legali in `it/`, `en/`, `es/` invece sono scritte a mano: se cambi il testo francese, aggiorna anche loro.
- **Foto e video**: originali in `_originali/` (restano solo sul Mac), versioni leggere in `img/` e `video/`. Un video con `src: null` in `content.js` mostra la sua foto.
- **Contatti**: solo WhatsApp. Tutti i bottoni aprono il questionario, che alla fine apre WhatsApp con il messaggio già scritto. I bottoni "Acheter" vanno diretti a Revolut.
- Regola dei testi: niente trattini lunghi (– o —). `genera-pagine.py` li segnala.

## Anteprima locale

```
python3 anteprima.py
```

poi apri http://localhost:8080 (ctrl+C per fermare). Supporta i video e non usa la cache.

## Pubblicare

1. Doppio clic su `prepara-pubblicazione.command` (oppure `./prepara-pubblicazione.command`): crea la cartella `da-pubblicare` con solo i file del sito.
2. Nella cartella del progetto:

```
npx wrangler@4.86.0 pages deploy da-pubblicare --project-name the-routine-coaching --branch main
```

La prima volta Wrangler chiede di accedere all'account Cloudflare (`npx wrangler@4.86.0 login`).
Si usa la versione 4.86.0 perché sul Mac c'è Node 20. Il push su GitHub **non** pubblica il sito.
Per tornare a una versione precedente: Cloudflare → Workers & Pages → the-routine-coaching → Deployments → "Rollback".

## Da completare

- Video per coaching e galleria (facoltativi: per ora ci sono foto)
- Indirizzo non pubblicato per scelta (si può aggiungere una domiciliazione in `mentions-legales.html` e traduzioni)
