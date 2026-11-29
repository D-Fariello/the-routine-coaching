-- Contatti di chi chiede il plan fessiers gratuito (database Cloudflare D1 "theroutine-leads").
-- Creazione tabella:  npx wrangler@4.86.0 d1 execute theroutine-leads --remote --file database/schema.sql
-- Vedere i contatti: Cloudflare → Storage & Databases → D1 → theroutine-leads → Console:
--   SELECT * FROM leads ORDER BY created_at DESC;
-- Solo chi ha accettato consigli e offerte: SELECT first_name, email FROM leads WHERE consent = 1;
CREATE TABLE IF NOT EXISTS leads (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT    NOT NULL,              -- data e ora (UTC) dell'ultima richiesta
  first_name  TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,       -- una riga per email: una nuova richiesta aggiorna la riga
  place       TEXT,                          -- "home" (a casa) o "gym" (in palestra)
  consent     INTEGER NOT NULL DEFAULT 0,    -- 1 = vuole ricevere consigli e offerte via email
  lang        TEXT,                          -- lingua del sito: fr, it, en, es
  source      TEXT    NOT NULL DEFAULT 'glute-plan'
);
