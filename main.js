/* =====================================================================
   DALILA, THE ROUTINE COACHING: main.js
   Testi (i18n.js), contenuti (content.js), questionario, WhatsApp, video.
   ===================================================================== */

import { content } from "./content.js";
import { i18n } from "./i18n.js";

window.__siteReady = true;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const scrollBehavior = () => (reduceMotion.matches ? "auto" : "smooth");
const autoplayOk = () => !reduceMotion.matches && !navigator.connection?.saveData;

/* ---------- Lingua: quella della pagina (/ = FR, /it/, /en/, /es/ generate da genera-pagine.py) ---------- */
const LANGS = ["fr", "it", "en", "es"];
const lang = LANGS.includes(document.documentElement.lang) ? document.documentElement.lang : "fr";

/** Percorso di un file di content.js, valido anche da /it/ /en/ /es/ (relativo a main.js) */
const asset = (path) => new URL(path, import.meta.url).href;
/** Link WhatsApp con messaggio precompilato */
const waLink = (text) => `https://wa.me/${content.socials.whatsapp}?text=${encodeURIComponent(text)}`;

const lookup = (dict, key) => key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), dict);
function t(key, vars = {}) {
  let s = lookup(i18n[lang], key) ?? lookup(i18n.fr, key) ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
const L = (v) => (v && typeof v === "object" ? v[lang] ?? v.fr : v);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const accentize = (s) => esc(s).replace(/([+·])/g, '<span class="acc">$1</span>');
const euro = (n) => (lang === "en" ? `€${n}` : `${n} €`);

/* ---------- Testi statici ---------- */
function applyStatic() {
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((pair) => {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
}

/* ---------- Numeri chiave ---------- */
function renderStats() {
  $("#stats").innerHTML = content.stats.map(({ value, label }) => `
    <div class="stat"><div class="stat__value${value == null ? " tbd" : ""}">${value == null ? esc(t("tbd.count")) : accentize(value)}</div>
    <p class="stat__label">${esc(t(`stats.${label}`))}</p></div>`).join("");
}

/* ---------- Programmi (schede) ---------- */
const daysLabel = (d) => (d == null ? "" : Array.isArray(d) ? t("programs.daysOr", { a: d[0], b: d[1] }) : t("programs.days", { n: d }));
let activeFamily = content.programs[0]?.id;
function renderPrograms() {
  $("#program-tabs").innerHTML = content.programs.map((p) => `
    <button type="button" class="tab" role="tab" id="tab-${p.id}" aria-controls="panel-${p.id}"
      aria-selected="${p.id === activeFamily}" tabindex="${p.id === activeFamily ? 0 : -1}" data-family="${p.id}">${esc(p.name)}</button>`).join("");
  $("#program-panels").innerHTML = content.programs.map((p) => `
    <div class="panel" role="tabpanel" id="panel-${p.id}" aria-labelledby="tab-${p.id}" ${p.id === activeFamily ? "" : "hidden"}>
      <p class="panel__family">${esc(t(`programs.family.${p.id}`))}</p>
      <ul class="levels">${p.levels.map((lv) => `
        <li>
          <p class="level__name">${esc(lv.name)}${lv.badge ? `<span class="level__badge">${esc(t(`programs.badge.${lv.badge}`))}</span>` : ""}</p>
          <p class="level__meta">${esc(t(`programs.levels.${lv.id}`))}${lv.days ? `<span class="level__days">${esc(daysLabel(lv.days))}</span>` : ""}</p>
          <span class="level__price">${esc(euro(lv.price))}</span>
          <a class="btn btn--primary btn--sm level__buy" href="${esc(lv.pay)}" target="_blank" rel="noopener" data-buy="${p.id}:${lv.id}">${esc(t("programs.buy"))}</a>
        </li>`).join("")}
      </ul>
      ${content.preview?.family === p.id ? `<button type="button" class="link-btn" data-preview>${esc(t("programs.preview", { name: findLevel(p.id, content.preview.level).lv.name }))}</button>` : ""}
    </div>`).join("");
}
const findLevel = (familyId, levelId) => {
  const p = content.programs.find((x) => x.id === familyId);
  return { p, lv: p?.levels.find((x) => x.id === levelId) };
};

/* Acquisto in 2 passi: 1) Revolut (nuova scheda) 2) conferma su WhatsApp con messaggio pronto.
   Senza JavaScript il bottone "Acheter" porta comunque a Revolut. */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-buy]");
  if (!b) return;
  const { p, lv } = findLevel(...b.dataset.buy.split(":"));
  if (!lv) return;
  e.preventDefault();
  const price = euro(lv.price);
  $("#buy-family").textContent = p.name;
  $("#buy-title").textContent = `${lv.name} · ${price}`;
  $("#buy-pay").href = lv.pay;
  $("#buy-pay").textContent = t("buy.pay", { price });
  $("#buy-wa").href = waLink(t("buy.msg", { name: `${p.name} ${lv.name}`, price }));
  $("#buy-dialog").showModal();
});

/* Estratto di un programma */
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-preview]")) return;
  const pv = content.preview;
  const { p, lv } = findLevel(pv.family, pv.level);
  $("#preview-program").textContent = `${p.name} · ${lv.name}`;
  const SHOWN = 3;   // esercizi visibili per tabella; gli altri restano nascosti (barre grigie, nessun testo)
  const bar = '<span class="locked-bar" aria-hidden="true"></span>';
  const table = (key, rows) => {
    const hidden = rows.length - SHOWN;
    return `
    <h3 class="preview__h">${esc(t(`preview.${key}`))}</h3>
    <table class="preview-table">
      <thead><tr><th>${esc(t("preview.exercise"))}</th><th>${esc(t("preview.sets"))}</th><th>${esc(t("preview.tips"))}</th></tr></thead>
      <tbody>${rows.slice(0, SHOWN).map(([n, s, c]) => `<tr><td>${esc(n)}</td><td>${esc(s)}</td><td>${esc(c)}</td></tr>`).join("")}
        ${hidden > 0 ? Array.from({ length: hidden }, () => `<tr class="locked" aria-hidden="true"><td>${bar}</td><td>${bar}</td><td>${bar}</td></tr>`).join("") : ""}
      </tbody>
    </table>
    ${hidden > 0 ? `<p class="locked-more">🔒 ${esc(t("preview.more", { n: hidden }))}</p>` : ""}`;
  };
  $("#preview-body").innerHTML = table("warmup", pv.warmup) + table("main", pv.main) +
    `<div class="actions"><a class="btn btn--primary" href="${esc(lv.pay)}" data-buy="${p.id}:${lv.id}">${esc(t("preview.cta", { name: lv.name, price: euro(lv.price) }))}</a></div>`;
  $("#preview-dialog").showModal();
});
/* Dall'estratto si passa all'acquisto: chiude l'estratto prima di aprire la finestra d'acquisto */
document.addEventListener("click", (e) => {
  if (e.target.closest("#preview-dialog [data-buy]")) $("#preview-dialog").close();
}, true);
function selectFamily(id, focus = false) {
  activeFamily = id;
  $$("#program-tabs .tab").forEach((b) => {
    const on = b.dataset.family === id;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  $$("#program-panels .panel").forEach((p) => { p.hidden = p.id !== `panel-${id}`; });
}
$("#program-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-family]");
  if (b) selectFamily(b.dataset.family);
});
$("#program-tabs").addEventListener("keydown", (e) => {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const ids = content.programs.map((p) => p.id);
  const i = ids.indexOf(activeFamily) + (e.key === "ArrowRight" ? 1 : -1);
  selectFamily(ids[(i + ids.length) % ids.length], true);
});

/* ---------- Risultati (nascosti se vuoti) ---------- */
function renderResults() {
  const ba = content.beforeAfter;
  const tm = content.testimonials || [];
  $("#resultats").hidden = !ba && !tm.length;
  $("#before-after").hidden = !ba;
  if (ba) {
    $("#before-after").innerHTML = `<img src="${esc(asset(ba.src))}" width="${ba.width}" height="${ba.height}" loading="lazy" decoding="async" alt="${esc(t("results.baAlt"))}">`;
  }
  $("#testimonials").innerHTML = tm.map((q) => `
    <figure class="quote">
      <blockquote>${esc(t(`results.${q.key}`))}</blockquote>
      ${q.name ? `<figcaption>${esc(q.name)}</figcaption>` : ""}
    </figure>`).join("");
}

/* ---------- Coaching ---------- */
function renderCoaching() {
  $("#price-coaching").textContent = content.coaching.price != null ? L(content.coaching.price) : t("coaching.priceTbd");
}

/* ---------- Massaggi ---------- */
function duration(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? t("massage.hoursMin", { h, m: String(m).padStart(2, "0") }) : t("massage.hours", { h });
}
function renderMassages() {
  $("#massage-list").innerHTML = content.massages.map((m) => `
    <li><span>${esc(t(`massage.items.${m.id}`))} <small>${esc(duration(m.minutes))}</small></span><b>${esc(euro(m.price))}</b></li>`).join("");
}

/* ---------- Podcast ---------- */
function renderPodcast() {
  const pc = content.podcast;
  $("#podcast").hidden = !pc?.episodes?.length;
  if (!pc?.episodes?.length) return;
  $("#episodes").innerHTML = pc.episodes.map((e) => `
    <li class="episode"><a href="${esc(e.url)}" target="_blank" rel="noopener" aria-label="${esc(t("podcast.watch", { guest: e.guest }))}">
      <img src="${esc(asset(e.image))}" width="640" height="360" loading="lazy" decoding="async" alt="">
      <h3>${esc(e.title)}</h3>
      <p>${esc(t("podcast.guest", { guest: e.guest }))} · ${esc(t("podcast.minutes", { n: e.minutes }))}</p>
    </a></li>`).join("");
  $$("[data-podcast]").forEach((a) => { if (pc[a.dataset.podcast]) a.href = pc[a.dataset.podcast]; });
}

/* ---------- Galleria (foto e video) ---------- */
function renderGallery() {
  const alt = esc(t("gallery.photoAlt"));
  $("#gallery").innerHTML = (content.photos.gallery || []).map((g) => /\.(mp4|webm|mov)$/i.test(g.src)
    ? `<li class="strip__item"><video muted loop playsinline preload="none" ${g.poster ? `poster="${esc(asset(g.poster))}"` : ""} data-src="${esc(asset(g.src))}" aria-label="${alt}"></video></li>`
    : `<li class="strip__item"><img src="${esc(asset(g.src))}" loading="lazy" decoding="async" alt="${alt}"></li>`).join("");
  $$("#gallery video").forEach((v) => {
    lazyVideo(v, 0.6);
    v.addEventListener("click", () => {   // clic = play / pausa
      if (v.paused) { delete v.dataset.userPaused; v.play().catch(() => {}); }
      else { v.dataset.userPaused = "1"; v.pause(); }
    });
  });
}
$$("[data-strip]").forEach((strip) => {
  const track = $(".strip__track", strip);
  const step = (dir) => {
    const item = track.querySelector(".strip__item");
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * ((item?.offsetWidth || 300) + gap), behavior: scrollBehavior() });
  };
  $("[data-strip-prev]", strip).addEventListener("click", () => step(-1));
  $("[data-strip-next]", strip).addEventListener("click", () => step(1));
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    $("[data-strip-prev]", strip).disabled = track.scrollLeft <= 2;
    $("[data-strip-next]", strip).disabled = track.scrollLeft >= max;
  };
  track.addEventListener("scroll", sync, { passive: true });
  addEventListener("resize", sync);
  new MutationObserver(sync).observe(track, { childList: true });
  track.addEventListener("load", sync, true);
  sync();
});

/* ---------- Video: caricati e avviati solo quando sono visibili ---------- */
function lazyVideo(video, threshold = 0.3) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && autoplayOk() && !video.dataset.userPaused) {
      if (!video.getAttribute("src") && video.dataset.src) video.src = video.dataset.src;
      if (video.getAttribute("src")) video.play().catch(() => {});
    } else if (!entry.isIntersecting) video.pause();
  }, { threshold }).observe(video);
}
/** Foto delle sezioni (content.photos) oppure, se indicato, un video al loro posto (content.sectionVideos) */
function setupMedia() {
  $$("[data-media]").forEach((fig) => {
    const key = fig.dataset.media;
    const img = $("img", fig);
    if (content.photos[key]) img.src = asset(content.photos[key]);
    const v = content.sectionVideos?.[key];
    if (!v?.src) return;
    const video = document.createElement("video");
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "none" });
    video.setAttribute("aria-hidden", "true");
    if (v.poster) video.poster = asset(v.poster);
    video.dataset.src = asset(v.src);
    img.replaceWith(video);
    lazyVideo(video);
  });
}

/* ---------- Hero: video nitido + lo stesso video sfocato come sfondo ---------- */
function setupHero() {
  const { video, videoMobile, poster } = content.hero;
  const imgs = [$(".hero__poster"), $(".hero__bg-poster")];
  if (poster) imgs.forEach((i) => { i.src = asset(poster); });
  if (!video) return;
  const main = $(".hero__video");
  const bg = $(".hero__bg-video");
  const toggle = $("[data-video-toggle]");
  const isDesktop = matchMedia("(min-width: 960px)");
  /* lo sfondo sfocato si usa solo su desktop (su telefono è nascosto) */
  const vids = () => (isDesktop.matches ? [main, bg] : [main]);
  [main, bg].forEach((v) => { v.muted = true; v.defaultMuted = true; if (poster) v.poster = asset(poster); });
  main.hidden = false;
  toggle.hidden = false;

  const update = () => {
    const label = t(main.paused ? "a11y.videoPlay" : "a11y.videoPause");
    toggle.setAttribute("aria-pressed", String(main.paused));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  };
  ["play", "pause"].forEach((ev) => main.addEventListener(ev, update));
  main.addEventListener("playing", () => { $(".hero__poster").hidden = true; }, { once: true });
  bg.addEventListener("playing", () => { $(".hero__bg-poster").hidden = true; }, { once: true });

  const src = () => asset(!isDesktop.matches && matchMedia("(max-width: 719px)").matches && videoMobile ? videoMobile : video);
  const play = () => vids().forEach((v) => {
    if (!v.getAttribute("src")) { v.src = src(); v.hidden = false; }
    const p = v.play();
    if (p) p.catch(() => update());   // autoplay bloccato dal browser: resta la foto e il bottone ▶
  });
  const pause = () => [main, bg].forEach((v) => v.pause());

  toggle.addEventListener("click", () => {
    if (main.paused) { toggle.dataset.userPaused = "false"; play(); }
    else { toggle.dataset.userPaused = "true"; pause(); }
  });
  /* parte da solo quando l'hero è visibile; con "riduci movimento" o "risparmio dati" aspetta il clic su ▶ */
  new IntersectionObserver(([entry]) => {
    if (toggle.dataset.userPaused === "true") return;
    if (entry.isIntersecting && (autoplayOk() || toggle.dataset.userPaused === "false")) play();
    else if (!entry.isIntersecting) pause();
  }).observe($(".hero"));
  update();
}

/* ---------- Foto e link da content.js ---------- */
function applyContentLinks() {
  $$("[data-photo]").forEach((img) => {
    const src = content.photos[img.dataset.photo];
    if (typeof src === "string") img.src = asset(src);
  });
  const s = content.socials;
  $$('[data-social="instagram"]').forEach((a) => { a.href = s.instagram; });
  $$('[data-social="podcast"]').forEach((a) => { a.href = s.podcast; });
  $("#year").textContent = new Date().getFullYear();
}

/* =====================================================================
   QUESTIONARIO → WhatsApp
   Aperto da ogni [data-quiz-open="tipo"]: "" = chiede il tipo di richiesta,
   altrimenti programme / nice / massage / other (domanda saltata).
   ===================================================================== */
const FORMULAS = ["programme", "nice", "massage", "other"];
const fiche = {};
function resetFiche(formula = "") {
  const preset = FORMULAS.includes(formula);
  Object.assign(fiche, {
    i: 0, preset, formula: preset ? formula : null,
    place: null, days: null, goal: null, massage: null, notes: "", firstName: "", lastName: "",
  });
}
const isTraining = () => fiche.formula === "programme" || fiche.formula === "nice";
const STEPS = [
  { id: "name", type: "form" },   // per primo: Dalila sa subito a chi risponde
  { id: "formula", type: "choice", options: FORMULAS, desc: true, skip: () => fiche.preset },
  { id: "place", type: "choice", options: ["home", "gym"], skip: () => fiche.formula !== "programme" },
  { id: "days", type: "choice", options: ["d2", "d3", "d4", "d5"], skip: () => !isTraining() },
  { id: "goal", type: "choice", options: ["tone", "shape", "glutes"], skip: () => !isTraining() },
  { id: "massage", type: "choice", options: () => content.massages.map((m) => m.id), skip: () => fiche.formula !== "massage" },
  { id: "notes", type: "form" },
];
const activeSteps = () => STEPS.filter((st) => !st.skip?.());
resetFiche();

function optionLabel(stepId, val) {
  if (stepId === "massage") return t(`massage.items.${val}`);
  return t(`fiche.${stepId}.${val}`);
}
function optionDesc(stepId, val) {
  if (stepId === "massage") {
    const m = content.massages.find((x) => x.id === val);
    return `${duration(m.minutes)} · ${euro(m.price)}`;
  }
  return t(`fiche.${stepId}.${val}D`);
}

function stepForm(id) {
  if (id === "name") {
    const field = (name, auto) => `<label class="fiche__field"><span>${esc(t(`fiche.name.${name}`))}</span>
      <input type="text" name="${name}" autocomplete="${auto}" required maxlength="60" value="${esc(fiche[name])}"></label>`;
    return `<div class="fiche__names">${field("firstName", "given-name")}${field("lastName", "family-name")}</div>`;
  }
  return `<label class="fiche__field"><span>${esc(t("fiche.notes.label"))} <small>(${esc(t("fiche.optional"))})</small></span>
    <textarea name="notes" rows="3" maxlength="600" placeholder="${esc(t("fiche.notes.ph"))}">${esc(fiche.notes)}</textarea></label>`;
}

const fullName = () => `${fiche.firstName.trim()} ${fiche.lastName.trim()}`.trim();
function ficheRows() {
  const rows = [[t("fiche.sum.name"), fullName()], [t("fiche.sum.formula"), t(`fiche.formula.${fiche.formula}`)]];
  for (const id of ["place", "days", "goal", "massage"]) {
    if (fiche[id] && activeSteps().some((s) => s.id === id)) rows.push([t(`fiche.sum.${id}`), optionLabel(id, fiche[id])]);
  }
  if (fiche.notes.trim()) rows.push([t("fiche.sum.notes"), fiche.notes.trim()]);
  return rows;
}
const ficheMessage = () =>
  [t("fiche.msgIntro", { name: fullName() }), "", ...ficheRows().slice(1).map(([k, v]) => t("fiche.row", { k, v }))].join("\n");

function renderQuiz() {
  const body = $("#quiz-body");
  const steps = activeSteps();
  const back = fiche.i > 0 ? `<button type="button" class="quiz__back" data-quiz-back>← ${esc(t("fiche.back"))}</button>` : "";

  if (fiche.i >= steps.length) {
    body.innerHTML = `
      <div class="quiz__result">
        <h3>${esc(t("fiche.sum.title"))}</h3>
        <dl class="fiche__sum">${ficheRows().map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <a class="wa-chat__btn fiche__send" href="${esc(waLink(ficheMessage()))}" target="_blank" rel="noopener">${$(".wa-chat__btn svg").outerHTML}<span>${esc(t("fiche.sum.send"))}</span></a>
        <p class="fiche__hint">${esc(t("fiche.sum.sendNote"))}</p>
      </div>
      <button type="button" class="quiz__back quiz__restart" data-quiz-back>← ${esc(t("fiche.sum.edit"))}</button>`;
    return;
  }

  const st = steps[fiche.i];
  const head = `
    <div class="quiz__step"><span>${esc(t("fiche.step", { n: fiche.i + 1, total: steps.length }))}</span>${back}</div>
    <div class="quiz__progress"><span style="width:${((fiche.i + 1) / (steps.length + 1)) * 100}%"></span></div>
    <p class="quiz__q">${esc(t(`fiche.${st.id}.q`)).replace(/ ([?!:])/g, " $1")}</p>`;

  if (st.type === "choice") {
    const opts = typeof st.options === "function" ? st.options() : st.options;
    const withDesc = st.desc || st.id === "massage";
    body.innerHTML = head + `<div class="quiz__options">${opts.map((val) => `
      <button type="button" class="quiz__opt${fiche[st.id] === val ? " is-selected" : ""}" data-quiz-answer="${val}">
        <span>${esc(optionLabel(st.id, val))}${withDesc ? `<small>${esc(optionDesc(st.id, val))}</small>` : ""}</span>
      </button>`).join("")}</div>`;
    return;
  }
  body.innerHTML = head + `
    <form class="fiche__form" data-step="${st.id}" novalidate>
      ${stepForm(st.id)}
      <button type="submit" class="btn btn--primary btn--block">${esc(t("fiche.next"))}</button>
    </form>`;
}

function goStep(delta) {
  fiche.i = Math.max(0, fiche.i + delta);
  renderQuiz();
  $("#quiz-body input, #quiz-body textarea, #quiz-body .quiz__opt, #quiz-body a")?.focus({ preventScroll: true });
}
$("#quiz-body").addEventListener("click", (e) => {
  const ans = e.target.closest("[data-quiz-answer]");
  if (ans) {
    fiche[activeSteps()[fiche.i].id] = ans.dataset.quizAnswer;
    return goStep(1);
  }
  if (e.target.closest("[data-quiz-back]")) goStep(-1);
});
$("#quiz-body").addEventListener("input", (e) => { if (e.target.name in fiche) fiche[e.target.name] = e.target.value; });
$("#quiz-body").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  $$("input", form).forEach((i) => { i.value = i.value.trim(); fiche[i.name] = i.value; });
  if (!form.checkValidity()) { form.reportValidity(); return; }
  goStep(1);
});

const quizDialog = $("#quiz-dialog");
document.addEventListener("click", (e) => {
  const opener = e.target.closest("[data-quiz-open]");
  if (!opener) return;
  e.preventDefault();
  if (document.body.classList.contains("menu-open")) setMenu(false);
  resetFiche(opener.dataset.quizOpen);
  renderQuiz();
  quizDialog.showModal();
  $("#quiz-body input")?.focus({ preventScroll: true });
});
$$("dialog").forEach((d) => d.addEventListener("click", (e) => {
  if (e.target === d || e.target.closest("[data-close-dialog]")) d.close();
}));
quizDialog.addEventListener("click", (e) => { if (e.target.closest("a")) quizDialog.close(); }, true);

/* ---------- Plan gratuito: modulo → contatto salvato (functions/api/freebie.js) → download del PDF ---------- */
const freeDialog = $("#freebie-dialog");
const freeForm = $("#freebie-form");
let freePdf = null;
function setFreebieView(done) {
  freeForm.hidden = done;
  $("#freebie-done").hidden = !done;
}
function downloadPdf() {
  if (!freePdf) return;
  const a = document.createElement("a");
  a.href = freePdf; a.download = "weekly-glute-plan.pdf";
  document.body.append(a); a.click(); a.remove();
}
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-freebie-open]")) return;
  e.preventDefault();
  setFreebieView(false);
  $("#freebie-error").hidden = true;
  freeDialog.showModal();
  $("input[name=firstName]", freeForm).focus({ preventScroll: true });
});
freeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#freebie-error");
  err.hidden = true;
  if (!freeForm.checkValidity()) { freeForm.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(freeForm));
  const btn = $("[type=submit]", freeForm);
  btn.disabled = true;
  btn.textContent = t("freebie.form.sending");
  try {
    const res = await fetch("/api/freebie", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ firstName: data.firstName, email: data.email, place: data.place || null,
        consent: data.consent === "on", lang, website: data.website }),
    });
    const out = await res.json();
    if (!res.ok || !out.ok) throw new Error(out.error || "server");
    freePdf = out.pdf;
    $("#freebie-done-title").textContent = t("freebie.form.doneTitle", { name: data.firstName.trim() });
    setFreebieView(true);
    downloadPdf();
  } catch (ex) {
    err.textContent = t(ex.message === "invalid" ? "freebie.form.invalid" : "freebie.form.error");
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = t("freebie.form.submit");
  }
});
$("#freebie-again").addEventListener("click", downloadPdf);
$("#freebie-programs").addEventListener("click", () => {
  freeDialog.close();
  selectFamily("booty");
});

/* ---------- WhatsApp: icona flottante + finestrella ---------- */
const waChat = $("#wa-chat");
const waFloat = $(".wa-float");
const waTeaser = $(".wa-teaser");
function setWaChat(open) {
  waChat.hidden = !open;
  if (open) waTeaser.classList.remove("is-shown");
  waFloat.setAttribute("aria-expanded", String(open));
  if (open) $(".wa-chat__btn", waChat).focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const opener = e.target.closest("[data-wa-open]");
  if (opener) {
    e.preventDefault();
    if (document.body.classList.contains("menu-open")) setMenu(false);
    setWaChat(opener === waFloat ? waChat.hidden : true);
    return;
  }
  if (waChat.hidden) return;
  if (e.target.closest("[data-wa-close], .wa-chat__btn") || !e.target.closest("#wa-chat")) setWaChat(false);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !waChat.hidden) { setWaChat(false); waFloat.focus(); } });

/* Icona viva: a ogni scroll (al massimo 1 volta ogni 4 s) saltello + etichetta che esce e rientra */
const WA_NUDGE_EVERY = 4000;
const WA_TEASER_FOR = 2600;
let waLastNudge = -Infinity;
let waTeaserTimer;
addEventListener("scroll", () => {
  const now = performance.now();
  if (now - waLastNudge < WA_NUDGE_EVERY || !waChat.hidden || document.body.classList.contains("menu-open")) return;
  waLastNudge = now;
  waFloat.classList.remove("is-nudging");
  void waFloat.offsetWidth;   // riavvia l'animazione CSS
  waFloat.classList.add("is-nudging");
  waTeaser.classList.add("is-shown");
  clearTimeout(waTeaserTimer);
  waTeaserTimer = setTimeout(() => waTeaser.classList.remove("is-shown"), WA_TEASER_FOR);
}, { passive: true });
waFloat.addEventListener("animationend", () => waFloat.classList.remove("is-nudging"));

/* ---------- Lingue (bandiere) ---------- */
const langBtn = $(".lang__current");
const langMenu = $("#lang-menu");
function setLang(open) {
  langMenu.hidden = !open;
  langBtn.setAttribute("aria-expanded", String(open));
  if (open) $('.lang__btn[aria-current="true"]', langMenu)?.focus({ preventScroll: true });
}
langBtn.addEventListener("click", () => setLang(langMenu.hidden));
document.addEventListener("click", (e) => { if (!langMenu.hidden && !e.target.closest(".lang")) setLang(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !langMenu.hidden) { setLang(false); langBtn.focus(); } });

/* ---------- Menu mobile ---------- */
const burger = $(".burger");
const menu = $("#mobile-menu");
function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", t(open ? "a11y.close" : "a11y.menu"));
  menu.hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
  document.body.classList.toggle("menu-open", open);
}
burger.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });
matchMedia("(min-width: 1100px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

/* ---------- Link attivo nel menu ---------- */
const navLinks = $$('.nav a[href^="#"]');
const spy = new IntersectionObserver((entries) => entries.forEach((entry) => {
  const href = `#${entry.target.id}`;
  if (entry.isIntersecting) navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === href));
  else navLinks.forEach((a) => { if (a.getAttribute("href") === href) a.classList.remove("is-active"); });
}), { rootMargin: "-45% 0px -50% 0px" });
navLinks.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) spy.observe(s); });

/* ---------- Init ---------- */
applyStatic();
applyContentLinks();
renderStats();
renderPrograms();
renderResults();
renderCoaching();
renderMassages();
renderGallery();
renderPodcast();
renderQuiz();
setupHero();
setupMedia();

/* Comparsa allo scroll (dopo il render, così include anche gli elementi generati) */
const revealer = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) { entry.target.classList.add("is-visible"); revealer.unobserve(entry.target); }
}), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
$$(".reveal:not(.is-visible)").forEach((el) => revealer.observe(el));
