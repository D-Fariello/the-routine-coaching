# Dalila, The Routine Coaching

Sito: https://theroutineofficial.com (Cloudflare Pages, progetto "the-routine-coaching", indirizzo di prova https://the-routine-coaching.pages.dev)

## Dove sta cosa

| Cosa voglio cambiare | Dove |
|---|---|
| **Testi** (in tutte le lingue) | `js/main.js`, in alto: un blocco per lingua (`it`, `en`, `es`, `fr`) |
| **Colori e font** | `css/style.css`, le prime righe (`:root`) |
| **Struttura delle sezioni, prezzi, link Revolut** | `index.html` |
| **Foto del sito** | `img/` (solo file `.webp`) |
| **Foto originali in alta qualità** | `_originali/` (non vengono pubblicate) |
| **Privacy** | `privacy.html` + i testi `priv.` in `js/main.js` |

Il francese è la lingua principale. Quando cambi un testo, cambialo in tutte e 4 le lingue.

## Aggiungere o cambiare una foto

1. Metti l'originale in `_originali/`.
2. Crea una versione leggera in `.webp` (larghezza massima circa 1600px) dentro `img/`.
3. Usa il nome del file `.webp` nel codice.

## Pubblicare

Nella cartella del progetto:

```
node scripts/build.js && npx wrangler@4.86.0 pages deploy dist --project-name the-routine-coaching --branch main
```

La prima volta Wrangler chiede di accedere all'account Cloudflare (`npx wrangler@4.86.0 login`).
Si usa la versione 4.86.0 perché sul Mac c'è Node 20: le versioni più recenti di Wrangler richiedono Node 22.
Il push su GitHub **non** pubblica il sito: serve sempre il comando qui sopra.

Prima di pubblicare, la build (`scripts/build.js`) controlla da sola e **si ferma se trova un errore**:

- una foto o un file citato nel codice che non esiste;
- un testo mancante in una delle 4 lingue;
- un trattino lungo (– o —) nei testi.

La build aggiorna da sola anche il numero di versione di CSS, JS e icone, così i visitatori vedono subito le modifiche.

Per provare il sito in locale prima di pubblicare: `node scripts/build.js` e poi apri la cartella `dist/` con un server locale.
