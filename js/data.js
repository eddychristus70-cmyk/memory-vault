/* =========================================================
   Memory Vault — data layer
   ---------------------------------------------------------
   Everything the app knows lives here: constants (packages,
   add-ons), seed data, and a tiny "store" that saves to
   localStorage (text data) and IndexedDB (photos/videos).

   To move to Firebase/Supabase later, replace the functions
   in the STORE section only — the UI code in app.js only
   talks to `DB` and `Media`.
   ========================================================= */

const PACKAGES = [
  { id: 'basic',   name: 'Basic Memory',        price: 200, tag: 'Start small',
    features: ['Digital guestbook station', 'Guest photo booth', 'Private digital album'] },
  { id: 'photo',   name: 'Photo & Message',     price: 350, tag: 'Most popular',
    features: ['Everything in Basic', 'Written wishes compiled', 'QR memory access for guests'] },
  { id: 'video',   name: 'Premium Video',       price: 600, tag: 'Full experience',
    features: ['Everything in Photo & Message', 'Guest video messages', 'Highlight video'] },
  { id: 'corp',    name: 'Corporate Event',     price: 900, tag: 'For organisations',
    features: ['Everything in Premium', 'Branded memory station', 'Extended coverage & storage'] }
];

const ADDONS = [
  'Video editing', 'Printed photographs', 'Personalised digital album',
  'Extended digital storage', 'Extra coverage hours'
];

const EVENT_TYPES = [
  { name: 'Wedding / Engagement', icon: '💍' }, { name: 'Birthday', icon: '🎂' },
  { name: 'Graduation', icon: '🎓' },          { name: 'Church Programme', icon: '⛪' },
  { name: 'Conference / Seminar', icon: '🎤' }, { name: 'Award Ceremony', icon: '🏆' },
  { name: 'Reunion / Social', icon: '🥂' }
];

const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];
const money = n => 'GH₵' + Number(n).toLocaleString('en-GH');
const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();

/* ---------- Seed content (shown the first time the app opens) ---------- */

// Colourful placeholder "photos" drawn as SVG so the demo needs no image files.
function seedPhoto(emoji, c1, c2) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='450'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
    <stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs>
    <rect width='600' height='450' fill='url(#g)'/>
    <circle cx='470' cy='90' r='70' fill='rgba(255,255,255,.12)'/>
    <circle cx='90' cy='380' r='90' fill='rgba(255,255,255,.1)'/>
    <text x='300' y='265' font-size='140' text-anchor='middle'>${emoji}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function seed() {
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const events = [
    { id: 'EV-ADWOA', title: "Adwoa's 30th Birthday", celebrant: 'Adwoa Mensah', type: 'Birthday',
      date: day(16), location: 'Labone, Accra', ownerEmail: 'ama@example.com', package: 'photo',
      status: 'Live', albumTitle: "Adwoa's 30 Years of Love",
      albumNote: 'Thank you all for celebrating with me. Every wish is treasured!' },
    { id: 'EV-KWEFU', title: "Kwabena & Efua's Wedding", celebrant: 'Kwabena & Efua', type: 'Wedding / Engagement',
      date: day(-19), location: 'East Legon, Accra', ownerEmail: 'kofi@example.com', package: 'video',
      status: 'Delivered', albumTitle: 'Our Day, Your Words',
      albumNote: 'Your love made our wedding unforgettable. Enjoy the memories.' }
  ];
  const sub = (eventId, type, name, extra) => ({ id: uid('S'), eventId, type, guest: name,
    createdAt: Date.now() - Math.floor(Math.random() * 5e6), status: 'approved', ...extra });
  const submissions = [
    sub('EV-ADWOA', 'photo', 'Yaw Boateng',  { src: seedPhoto('🎂', '#f6c453', '#e0702b') }),
    sub('EV-ADWOA', 'wish',  'Aunty Grace',  { text: 'Happy 30th, Adwoa! May God keep adding sweetness to every year. We love you endlessly.' }),
    sub('EV-ADWOA', 'photo', 'Naa Lamiokor', { src: seedPhoto('🥳', '#7b5cff', '#ff6fa8') }),
    sub('EV-ADWOA', 'video', 'Kojo & Ama',   { demo: true, caption: 'Birthday song from the cousins' }),
    sub('EV-ADWOA', 'wish',  'Selasi',       { text: 'Thirty looks amazing on you. Here is to dancing until sunrise!', status: 'pending' }),
    sub('EV-ADWOA', 'photo', 'Mr. Tetteh',   { src: seedPhoto('🎈', '#2fb7a3', '#2c6fd6'), status: 'pending' }),
    sub('EV-ADWOA', 'wish',  'Anonymous',    { text: 'This one is hidden by the organiser.', status: 'hidden' }),
    sub('EV-KWEFU', 'photo', 'Mama Efua',    { src: seedPhoto('💐', '#ff9a9e', '#c16bff') }),
    sub('EV-KWEFU', 'wish',  'Pastor Mensah',{ text: 'May your home be a place of peace, laughter and endless grace.' }),
    sub('EV-KWEFU', 'video', 'Best Man',     { demo: true, caption: 'Speech highlights' }),
    sub('EV-KWEFU', 'photo', 'Dela',         { src: seedPhoto('💍', '#f2c94c', '#bb6bd9') }),
    sub('EV-KWEFU', 'wish',  'Aba & Kofi',   { text: 'Wishing you a lifetime of adventures together. Akwaaba to married life!' })
  ];
  const bk = (name, event, pkg, status, d, extra) => ({ id: uid('MV'), name, phone: '024' + Math.floor(1e6 + Math.random() * 9e6),
    email: name.split(' ')[0].toLowerCase() + '@example.com', eventType: event, date: day(d), location: 'Accra',
    guests: 80, package: pkg, addons: [], notes: '', status, createdAt: Date.now() - Math.abs(d) * 864e5, ...extra });
  const bookings = [
    bk('Ama Owusu', 'Birthday', 'photo', 'Completed', -30, { email: 'ama@example.com' }),
    bk('Kofi Asante', 'Wedding / Engagement', 'video', 'Completed', -19, { email: 'kofi@example.com', guests: 250 }),
    bk('Grace Nartey', 'Church Programme', 'basic', 'Confirmed', 9),
    bk('Accra Tech Summit', 'Conference / Seminar', 'corp', 'Confirmed', 24, { guests: 400 }),
    bk('Nana Akua', 'Graduation', 'photo', 'Pending', 33),
    bk('Samuel Dzidzienyo', 'Reunion / Social', 'basic', 'Pending', 41)
  ];
  const users = [
    { email: 'admin@memoryvault.com', password: 'admin123', name: 'Admin', role: 'admin' },
    { email: 'ama@example.com',  password: 'ama123',  name: 'Ama Owusu',   role: 'organiser' },
    { email: 'kofi@example.com', password: 'kofi123', name: 'Kofi Asante', role: 'organiser' }
  ];
  return { events, submissions, bookings, users };
}

/* =========================== STORE =========================== */

const DB_KEY = 'mv_db_v1';
let _mem = null; // fallback if localStorage is blocked

const DB = {
  data() {
    if (_mem) return _mem;
    try { const raw = localStorage.getItem(DB_KEY); if (raw) { _mem = JSON.parse(raw); return _mem; } } catch (e) {}
    _mem = seed(); DB.save(); return _mem;
  },
  save() { try { localStorage.setItem(DB_KEY, JSON.stringify(_mem)); } catch (e) { console.warn('Storage full or blocked', e); } },
  reset() { _mem = seed(); DB.save(); },
  event: id => DB.data().events.find(e => e.id === id),
  eventSubs: id => DB.data().submissions.filter(s => s.eventId === id).sort((a, b) => b.createdAt - a.createdAt),
  approvedSubs: id => DB.eventSubs(id).filter(s => s.status === 'approved')
};

// Photos & videos are blobs, which are too big for localStorage, so they go in IndexedDB.
const Media = {
  _db: null,
  open() {
    if (Media._db) return Promise.resolve(Media._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('mv_media', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => { Media._db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  },
  async put(id, blob) {
    const db = await Media.open();
    return new Promise((res, rej) => { const t = db.transaction('blobs', 'readwrite'); t.objectStore('blobs').put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
  async get(id) {
    const db = await Media.open();
    return new Promise((res, rej) => { const q = db.transaction('blobs').objectStore('blobs').get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  },
  async del(id) {
    try { const db = await Media.open(); db.transaction('blobs', 'readwrite').objectStore('blobs').delete(id); } catch (e) {}
  }
};
