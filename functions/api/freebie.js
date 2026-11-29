/* Cloudflare Pages Function: POST /api/freebie
   Riceve il modulo del plan gratuito, salva il contatto nel database D1 (binding "DB")
   e risponde con il link del PDF da scaricare.
   Nessun dato viene inviato a terzi; l'indirizzo IP non viene salvato. */

const PDF = "/dl/weekly-glute-plan-76ab98fe.pdf";   // percorso non indicizzato (vedi robots.txt e _headers)
const LANGS = ["fr", "it", "en", "es"];
const PLACES = ["home", "gym"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "invalid" }, 400); }

  // campo trappola per i robot: se è compilato fingiamo successo senza salvare niente
  if (body.website) return json({ ok: true, pdf: PDF });

  const firstName = String(body.firstName ?? "").trim().slice(0, 60);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 120);
  const place = PLACES.includes(body.place) ? body.place : null;
  const consent = body.consent === true ? 1 : 0;
  const lang = LANGS.includes(body.lang) ? body.lang : "fr";
  if (!firstName || !EMAIL.test(email)) return json({ ok: false, error: "invalid" }, 400);

  try {
    await env.DB.prepare(
      `INSERT INTO leads (created_at, first_name, email, place, consent, lang)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(email) DO UPDATE SET created_at = ?1, first_name = ?2, place = ?4,
         consent = MAX(consent, ?5), lang = ?6`
    ).bind(new Date().toISOString(), firstName, email, place, consent, lang).run();
  } catch (e) {
    return json({ ok: false, error: "server" }, 500);
  }
  return json({ ok: true, pdf: PDF });
}

export const onRequest = () => json({ ok: false, error: "method" }, 405);
