/* =====================================================================
   CONTENT: tutti i dati variabili del sito (foto, video, prezzi, link).
   I testi stanno in i18n.js; qui solo valori che non dipendono dalla lingua
   (oppure oggetti { fr, it, en, es } quando serve).

   Regola: un valore a null (o una lista vuota) viene mostrato come
   segnaposto [X], oppure il blocco resta nascosto.
   ===================================================================== */

export const content = {
  /* Fascia dei 3 numeri sotto l'hero. value: testo grande ("+" e "·" diventano color accento).
     label: chiave del testo in i18n.js (stats.xxx). value null = segnaposto [X]. */
  stats: [
    { value: "12", label: "weeks" },      // durata di ogni programma
    { value: "8",  label: "programs" },   // Gym 3 + Home 3 + Booty 2
    { value: "4",  label: "languages" },  // programmi in FR, IT, EN, ES
  ],

  /* Programmi online (offerta principale). Prezzi in euro, link di pagamento Revolut.
     id: chiave dei testi in i18n.js (programs.levels.<id>) */
  programs: [
    {
      id: "gym", name: "Gym Routine",
      levels: [
        { id: "base",  name: "Base",  days: "3",   price: 99,  pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=9900&note=Base%20Gym" },
        { id: "shape", name: "Shape", days: "4",   price: 129, pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=12900&note=Shape%20Gym", badge: "popular" },
        { id: "elite", name: "Elite", days: [5, 6], price: 159, pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=15900&note=Elite%20Gym" },
      ],
    },
    {
      id: "home", name: "Home Routine",
      levels: [
        { id: "essentials", name: "Essentials", days: "2", price: 59,  pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=5900&note=Essentials%20Home" },
        { id: "active",     name: "Active",     days: "3", price: 89,  pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=8900&note=Active%20Home", badge: "popular" },
        { id: "pro",        name: "Pro",        days: "5", price: 119, pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=11900&note=Pro%20Home" },
      ],
    },
    {
      id: "booty", name: "Booty Specialization",
      levels: [
        { id: "bootyHome", name: "Booty at Home",    days: null, price: 79, pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=7900&note=Booty%20at%20Home" },
        { id: "bootyGym",  name: "Booty at the Gym", days: null, price: 99, pay: "https://revolut.me/dalilab3r5?currency=EUR&amount=9900&note=Booty%20at%20the%20Gym", badge: "coach" },
      ],
    },
  ],

  /* Coaching 1:1 a Nizza. price: stringa libera (es. "60 € / séance") oppure null = "Tarif sur demande" */
  coaching: { price: null },

  /* Massaggi drenanti: durata in minuti, prezzo in euro. id = chiave testi (massage.items.<id>) */
  massages: [
    { id: "full",  minutes: 120, price: 185 },
    { id: "legs",  minutes: 60,  price: 105 },
    { id: "belly", minutes: 60,  price: 105 },
    { id: "combo", minutes: 90,  price: 145 },
  ],

  /* Risultati: prima/dopo (un'unica immagine già affiancata) + testimonianze.
     Se entrambi vuoti, la sezione non compare. */
  beforeAfter: { src: "img/prima-dopo.webp", width: 900, height: 1586 },
  testimonials: [
    { name: "Nunzia I.",   key: "t1" },
    { name: "Princess L.", key: "t2" },
    { name: "Carly M.",    key: "t3" },
  ],

  /* Foto (tutte mostrate in formato 4:5, ritagliate al centro) */
  photos: {
    programs: "img/hero-63.webp",       // accanto a "Ton programme"
    coaching: "img/quiz-48.webp",       // accanto al coaching (sostituibile con un video: sectionVideos.coaching)
    massage: "img/massaggi/corpo.webp",
    about: "img/contatti-18.webp",
    avatar: "img/hero-63.webp",
    /* Galleria scorrevole: foto e/o video (un elemento con src .mp4 diventa video, con poster) */
    gallery: [
      { src: "img/gallery/hyrox-sled.webp" },    // _originali/galleria/IMG_6844.JPG (ritaglio verticale)
      { src: "img/gallery/dalila-4.webp" },
      { src: "img/gallery/hyrox-corsa.webp" },   // _originali/galleria/IMG_6842.JPG (ritaglio verticale)
      { src: "img/gallery/dalila-12.webp" },
      { src: "img/gallery/03.webp" },
      { src: "img/gallery/dalila-35.webp" },
      { src: "img/gallery/04.webp" },
      { src: "img/gallery/02.webp" },
      { src: "img/gallery/dalila-28.webp" },
      { src: "img/gallery/06.webp" },
      { src: "img/gallery/dalila-40.webp" },
    ],
  },

  /* Hero: video di sfondo (muto, in loop). video null = si vede solo la foto (poster). */
  hero: {
    video: "video/hero.mp4",   // _originali/ecc728dc….mp4, verticale 720×1280, 11 s
    videoMobile: null,         // versione più leggera per telefono (facoltativa)
    poster: "video/hero.jpg",  // fotogramma a 7 s
  },

  /* Video al posto della foto in una sezione (muti, in loop, partono solo quando sono visibili).
     es. coaching: { src: "video/coaching.mp4", poster: "video/coaching.jpg" }. Vuoto = foto di photos. */
  sectionVideos: {},

  /* Contatti. whatsapp: solo cifre, prefisso internazionale senza + */
  socials: {
    whatsapp: "33635130187",
    instagram: "https://www.instagram.com/imlalifi/",
    instagramHandle: "@imlalifi",
    podcast: "https://podcast.theroutineofficial.com",
    email: "contact@theroutinehq.com",
  },
};
