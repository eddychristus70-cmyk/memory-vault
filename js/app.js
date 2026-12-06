/* =========================================================
   Memory Vault — application logic
   Hash router + views. Sections:
   1. helpers   2. shared UI (nav, footer, fx)   3. views
   4. global event handling   5. boot
   ========================================================= */

/* ------------------------- 1. helpers ------------------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = d => { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
const baseUrl = () => location.href.split('#')[0];
const stationUrl = id => baseUrl() + '#/station/' + id;
const albumUrl = id => baseUrl() + '#/album/' + id;

function logo(id = 'g') {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FD8D2"/><stop offset="1" stop-color="#178F8A"/></linearGradient></defs>
  <circle cx="60" cy="60" r="56" fill="#0F4C5C" stroke="url(#${id})" stroke-width="4"/><circle cx="60" cy="60" r="44" fill="none" stroke="url(#${id})" stroke-width="2" stroke-dasharray="3 5"/>
  <g stroke="url(#${id})" stroke-width="3" stroke-linecap="round"><line x1="60" y1="10" x2="60" y2="18"/><line x1="60" y1="102" x2="60" y2="110"/><line x1="10" y1="60" x2="18" y2="60"/><line x1="102" y1="60" x2="110" y2="60"/></g>
  <path d="M60 80 C38 64 40 46 52 46 C57 46 60 50 60 53 C60 50 63 46 68 46 C80 46 82 64 60 80Z" fill="url(#${id})"/><circle cx="60" cy="58" r="3.2" fill="#0F4C5C"/><rect x="58.6" y="58" width="2.8" height="9" rx="1.2" fill="#0F4C5C"/></svg>`;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 3200);
}

function confetti(n = 70) {
  const colors = ['#7FD8D2', '#1FA6A0', '#ffffff', '#ff8fa3', '#8fb4ff', '#7be0b5'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
    c.style.setProperty('--x', (Math.random() * 200 - 100) + 'px'); c.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
    c.style.animationDuration = 2 + Math.random() * 2.2 + 's'; c.style.animationDelay = Math.random() * .6 + 's';
    c.style.borderRadius = Math.random() > .5 ? '50%' : '2px';
    document.body.appendChild(c); setTimeout(() => c.remove(), 5200);
  }
}

// Session (demo auth — see README for a real Firebase/Supabase swap)
const getUser = () => { try { const e = localStorage.getItem('mv_session'); return DB.data().users.find(u => u.email === e) || null; } catch (x) { return null; } };
const setSession = email => { try { email ? localStorage.setItem('mv_session', email) : localStorage.removeItem('mv_session'); } catch (x) {} };

// Resize a photo to keep storage small
function resizeImage(file, max = 1000) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('resize failed')); }, 'image/jpeg', .82);
    };
    img.onerror = () => rej(new Error('bad image')); img.src = url;
  });
}

// Fill <img>/<video> elements that point at IndexedDB blobs
function hydrateMedia(root) {
  $$('[data-mid]', root).forEach(el => Media.get(el.dataset.mid).then(b => { if (b) el.src = URL.createObjectURL(b); }).catch(() => {}));
}
function renderQRs(root) {
  $$('.qr', root).forEach(el => {
    el.innerHTML = '';
    if (typeof QRCode === 'undefined') { el.innerHTML = `<small style="max-width:220px;word-break:break-all">${esc(el.dataset.text)}</small>`; return; }
    new QRCode(el, { text: el.dataset.text, width: 190, height: 190, colorDark: '#0F4C5C', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  });
}

/* A single media/wish card used in albums, dashboards and admin */
function mediaCard(s, tools = '') {
  const who = esc(s.guest || 'Guest');
  let inner;
  if (s.type === 'photo') inner = `<div class="mcard" data-lb="photo"><img ${s.src ? `src="${s.src}"` : `data-mid="${s.mid}"`} alt="Photo from ${who}" loading="lazy"><div class="cap">📷 ${who}</div></div>`;
  else if (s.type === 'video' && s.demo) inner = `<div class="mcard demo"><div class="play">▶</div><div class="cap">🎥 ${esc(s.caption || 'Video message')}<br>${who} · sample</div></div>`;
  else if (s.type === 'video') inner = `<div class="mcard" data-lb="video"><video data-mid="${s.mid}" playsinline muted preload="metadata"></video><div class="cap">🎥 ${who}</div></div>`;
  else inner = `<div class="mcard wish" data-lb="wish"><q>${esc(s.text)}</q><div class="cap">— ${who}</div></div>`;
  return `<div class="mwrap">${inner}${tools}</div>`;
}
const subTools = (s, admin) => `<div class="mact"><span class="status s-${s.status}">${s.status}</span>
  ${s.status !== 'approved' ? `<button class="btn btn-sm btn-ok" data-act="approve" data-id="${s.id}">Approve</button>` : ''}
  ${s.status !== 'hidden' ? `<button class="btn btn-sm btn-danger" data-act="hide" data-id="${s.id}">Hide</button>` : ''}
  ${admin ? `<button class="btn btn-sm btn-ghost" data-act="del" data-id="${s.id}" title="Delete">🗑</button>` : ''}</div>`;

/* ------------------------- 2. shared UI ------------------------- */
function onScroll() { const n = $('#navbar'); if (n) n.classList.toggle('solid', scrollY > 40 || !$('.hero, .page-hero')); }
addEventListener('scroll', onScroll, { passive: true });

/* Animations that every page can opt into by markup: .reveal, .tilt, [data-count], [data-w], .steps */
let _io;
function initFx(root) {
  if (_io) _io.disconnect();
  _io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target; el.classList.add('in'); _io.unobserve(el);
    if (el.dataset.count) countUp(el);
    if (el.dataset.w) el.style.width = el.dataset.w + '%';
  }), { threshold: .15 });
  $$('.reveal, .steps, [data-count], [data-w]', root).forEach(el => _io.observe(el));
  $$('.tilt', root).forEach(el => {
    el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(700px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-6px)`; });
    el.addEventListener('mouseleave', () => el.style.transform = '');
  });
}
function countUp(el) {
  const end = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / 1400), v = Math.round(end * (1 - Math.pow(1 - p, 3))); el.textContent = pre + v.toLocaleString() + suf; if (p < 1) requestAnimationFrame(f); })(t0);
}

/* ------------------------- 3. views ------------------------- */
/* Each view returns { html, mount?, bare? }.  bare = hide nav/footer. */

/* ---- Booking form ---- */
function viewBook(q) {
  const sel = PACKAGES.find(p => p.id === q.pkg) ? q.pkg : 'photo';
  return {
    html: `<div class="page-pad dash" style="padding-top:130px"><div class="container"><div class="section-head"><span class="kicker">Book</span><h1 style="font-size:clamp(1.8rem,4.2vw,3rem)">Reserve your <span class="gold-text">memory station</span></h1><p class="muted">Tell us about your event and we'll confirm shortly.</p></div>
    <div class="form-card" id="bookCard"><form id="bookForm" novalidate><div class="fgrid">
      <div><label class="f" for="b_name">Full name *</label><input id="b_name" type="text" autocomplete="name"><div class="err">Please enter your name</div></div>
      <div><label class="f" for="b_phone">Phone / WhatsApp *</label><input id="b_phone" type="tel" autocomplete="tel" placeholder="024 000 0000"><div class="err">Enter a valid phone number</div></div>
      <div><label class="f" for="b_email">Email *</label><input id="b_email" type="email" autocomplete="email"><div class="err">Enter a valid email</div></div>
      <div><label class="f" for="b_type">Event type *</label><select id="b_type">${EVENT_TYPES.map(e => `<option ${q.type === e.name ? 'selected' : ''}>${e.name}</option>`).join('')}</select></div>
      <div><label class="f" for="b_date">Event date *</label><input id="b_date" type="date" min="${new Date().toISOString().slice(0, 10)}"><div class="err">Choose a future date</div></div>
      <div><label class="f" for="b_loc">Location *</label><input id="b_loc" type="text" placeholder="Venue, area, city"><div class="err">Where is the event?</div></div>
      <div><label class="f" for="b_guests">Expected guests</label><input id="b_guests" type="number" min="1" value="100"></div><div></div>
      <div class="full"><label class="f">Package *</label><div class="pkg-pick">${PACKAGES.map(p => `<label><input type="radio" name="pkg" value="${p.id}" ${p.id === sel ? 'checked' : ''}><b>${p.name}</b><span>${money(p.price)}</span></label>`).join('')}</div></div>
      <div class="full"><label class="f">Add-ons (quoted on request)</label><div class="checks">${ADDONS.map(a => `<label><input type="checkbox" name="addon" value="${a}">${a}</label>`).join('')}</div></div>
      <div class="full"><label class="f" for="b_notes">Notes</label><textarea id="b_notes" placeholder="Theme, colours, special requests..."></textarea></div>
      <div class="full"><button class="btn btn-gold" style="width:100%">Submit booking</button></div></div></form></div></div></div>`,
    mount() { const u = getUser(); if (!u || u.role === 'admin') return; const set = (id, v) => { const el = $('#' + id); if (el && !el.value && v) el.value = v; }; set('b_name', u.name); set('b_email', u.email); }
  };
}
function submitBooking() {
  const v = id => $('#' + id).value.trim(), bad = (id, cond) => { $('#' + id).classList.toggle('invalid', cond); return cond; };
  const errs = [bad('b_name', !v('b_name')), bad('b_phone', !/^[+\d][\d\s-]{8,}$/.test(v('b_phone'))), bad('b_email', !/^\S+@\S+\.\S+$/.test(v('b_email'))), bad('b_date', !v('b_date')), bad('b_loc', !v('b_loc'))];
  if (errs.some(Boolean)) { $('.invalid')?.focus(); return; }
  const b = { id: uid('MV'), name: v('b_name'), phone: v('b_phone'), email: v('b_email').toLowerCase(), eventType: v('b_type'), date: v('b_date'), location: v('b_loc'),
    guests: +v('b_guests') || 0, package: $('input[name=pkg]:checked').value, addons: $$('input[name=addon]:checked').map(x => x.value), notes: v('b_notes'), status: 'Pending', createdAt: Date.now(), userEmail: (getUser() || {}).email || null };
  b.payments = []; DB.data().bookings.unshift(b); DB.save();
  const p = pkgById(b.package);
  $('#bookCard').innerHTML = `<div class="center"><svg class="check-anim" viewBox="0 0 96 96" fill="none" stroke="#1FA6A0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="48" r="44"/><path d="M28 50l14 14 27-30"/></svg>
    <h2>Booking received!</h2><p class="muted">Thank you, ${esc(b.name.split(' ')[0])}. We'll contact you on ${esc(b.phone)} to confirm.</p></div>
    <div class="summary"><dl><dt>Reference</dt><dd>${b.id}</dd><dt>Event</dt><dd>${esc(b.eventType)}</dd><dt>Date</dt><dd>${fmtDate(b.date)}</dd><dt>Location</dt><dd>${esc(b.location)}</dd><dt>Package</dt><dd>${p.name} · ${money(p.price)}</dd>
    ${b.addons.length ? `<dt>Add-ons</dt><dd>${b.addons.map(esc).join(', ')}</dd>` : ''}<dt>Status</dt><dd><span class="status s-Pending">Pending</span></dd></dl></div>
    <div class="paybox" id="payBox">${payBoxInner(b)}</div>
    ${getUser() ? `<p class="muted center" style="font-size:.88rem">✔ Saved to your dashboard.</p>` : `<p class="muted center" style="font-size:.88rem">Want to track this booking? <a href="#/login" style="color:var(--gold-3);font-weight:700">Log in or sign up</a> using <b>${esc(b.email)}</b>, or add booking reference <b>${b.id}</b> to your dashboard.</p>`}
    <div class="row"><a class="btn btn-navy" href="#/">Back home</a><a class="btn btn-gold" href="#/book">Book another</a></div>`;
  confetti(); scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---- Guest memory station (opened from QR code, no login) ---- */
let st = {};
function viewStation(id) {
  const ev = DB.event(id);
  if (!ev) return { bare: true, html: `<div class="station"><div class="wrap thanks"><div class="heart">🔍</div><h2>Event not found</h2><p>This QR code isn't linked to an event. Please ask the host.</p><a class="btn btn-gold" href="#/">Go home</a></div></div>` };
  st = { step: 'home', ev, name: (() => { try { return sessionStorage.getItem('mv_guest') || ''; } catch (e) { return ''; } })() };
  return { bare: true, html: `<div class="station"><div class="wrap"><div class="top"><a class="brand" href="#/">${logo('gs')}<span>Memory Vault</span></a></div><div id="stRoot"></div></div></div>`, mount: drawStation };
}
function drawStation() {
  const ev = st.ev, root = $('#stRoot'); if (!root) return;
  const n = DB.eventSubs(ev.id).length;
  const consent = `<label class="consent"><input type="checkbox" id="st_ok"><span>I agree to share this with the host of "${esc(ev.title)}" and Memory Vault. It stays private and appears in the album only if the host approves it.</span></label>`;
  const nameField = `<label class="f" for="st_name" style="color:var(--gold-2)">Your name</label><input id="st_name" type="text" placeholder="e.g. Aunty Grace" value="${esc(st.name)}" maxlength="40">`;
  const back = `<button class="back" data-act="st-home">← Back</button>`;
  if (st.step === 'home') {
    root.innerHTML = `<div class="welcome"><small>${esc(ev.type)} · ${fmtDate(ev.date)}</small><div class="ev">${esc(ev.title)}</div><p style="color:#BCD6DA">Celebrating <b style="color:var(--gold-2)">${esc(ev.celebrant)}</b>. Leave a memory they'll treasure.</p><span class="counter-pill">✨ ${n} memories shared so far</span></div>
    <div class="actions"><button class="action" data-act="st-go" data-step="photo"><div class="ico">📷</div><div><b>Take a photo</b><span>Snap or upload a picture</span></div></button>
    <button class="action" data-act="st-go" data-step="video"><div class="ico">🎥</div><div><b>Record a video message</b><span>Up to 30 seconds</span></div></button>
    <button class="action" data-act="st-go" data-step="wish"><div class="ico">✍️</div><div><b>Write a wish</b><span>A note from the heart</span></div></button></div>
    <p class="center" style="margin-top:26px"><a href="#/album/${ev.id}" style="color:var(--gold-2)">View the shared album →</a></p>`;
  } else if (st.step === 'photo') {
    root.innerHTML = `${back}<div class="panel"><h3>📷 Share a photo</h3><input id="st_file" type="file" accept="image/*" capture="environment" hidden>
      <div id="st_prev"></div><button class="btn btn-gold" style="width:100%" data-act="pick-file">${st.blob ? 'Choose a different photo' : 'Take or choose a photo'}</button>
      <div style="margin-top:14px">${nameField}</div>${consent}<button class="btn btn-gold" style="width:100%" id="st_send" ${st.blob ? '' : 'disabled'}>Send photo</button></div>`;
    if (st.blob) $('#st_prev').innerHTML = `<img class="preview" src="${st.preview}" alt="Your photo preview">`;
    $('#st_file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { st.blob = await resizeImage(f); st.preview = URL.createObjectURL(st.blob); drawStation(); } catch (x) { toast('That image could not be read'); } };
  } else if (st.step === 'video') {
    root.innerHTML = `${back}<div class="panel"><h3>🎥 Record a video message</h3><div id="st_vid">${st.blob ? `<video class="preview" src="${st.preview}" controls playsinline></video>` : `<video class="preview" id="st_live" muted playsinline hidden></video>`}</div>
      <p id="st_rec" class="center" style="color:var(--gold-2)" hidden><span class="rec-dot"></span><span id="st_t">30</span>s left</p>
      <div class="row" id="st_btns">${st.blob ? `<button class="btn btn-ghost" data-act="vid-retake">Retake</button>` : `<button class="btn btn-gold" data-act="vid-start">● Start recording</button>`}</div>
      ${st.blob ? '' : `<p class="center" style="font-size:.85rem;margin:10px 0 0;color:#A8C6CC">or <label style="text-decoration:underline;cursor:pointer">upload a video<input id="st_vfile" type="file" accept="video/*" capture="user" hidden></label></p>`}
      <div style="margin-top:14px">${nameField}</div>${consent}<button class="btn btn-gold" style="width:100%" id="st_send" ${st.blob ? '' : 'disabled'}>Send video</button></div>`;
    const vf = $('#st_vfile'); if (vf) vf.onchange = e => { const f = e.target.files[0]; if (!f) return; if (f.size > 40e6) return toast('Video is too large (max 40MB)'); st.blob = f; st.preview = URL.createObjectURL(f); drawStation(); };
  } else if (st.step === 'wish') {
    root.innerHTML = `${back}<div class="panel"><h3>✍️ Write a wish</h3><label class="f" for="st_text" style="color:var(--gold-2)">Your message for ${esc(ev.celebrant)}</label><textarea id="st_text" maxlength="500" placeholder="Wishing you...">${esc(st.text || '')}</textarea>
      <div style="margin-top:14px">${nameField}</div>${consent}<button class="btn btn-gold" style="width:100%" id="st_send">Send wish</button></div>`;
  } else if (st.step === 'done') {
    root.innerHTML = `<div class="thanks"><div class="heart">💛</div><h2>Thank you${st.name ? ', ' + esc(st.name.split(' ')[0]) : ''}!</h2><p style="color:#BCD6DA">Your memory has been saved for ${esc(ev.celebrant)}. It will appear in the album once the host approves it.</p>
      <div class="actions"><button class="btn btn-gold" data-act="st-home">Share another memory</button><a class="btn btn-ghost" href="#/album/${ev.id}">View the album</a></div></div>`;
    confetti(90);
  }
  const send = $('#st_send'); if (send) send.onclick = sendMemory;
}
async function sendMemory() {
  const ev = st.ev, name = ($('#st_name').value || '').trim() || 'Guest', ok = $('#st_ok').checked;
  if (!ok) { $('#st_ok').closest('.consent').style.animation = 'shake .4s'; return toast('Please tick the consent box first'); }
  const s = { id: uid('S'), eventId: ev.id, type: st.step, guest: name, status: 'pending', createdAt: Date.now() };
  if (st.step === 'wish') { const t = ($('#st_text').value || '').trim(); if (!t) return toast('Please write your wish first'); s.text = t; }
  else { s.mid = uid('M'); try { await Media.put(s.mid, st.blob); } catch (e) { return toast('Could not save your file. Storage may be blocked.'); } }
  try { sessionStorage.setItem('mv_guest', name); } catch (e) {}
  DB.data().submissions.push(s); DB.save(); st.name = name; st.blob = null; st.text = ''; st.step = 'done'; drawStation();
}
let _stream, _rec, _tick;
async function startRecording() {
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Recording is not supported here. Use "upload a video".');
  try {
    _stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
    const live = $('#st_live'); live.hidden = false; live.srcObject = _stream; live.play();
    const chunks = []; _rec = new MediaRecorder(_stream); _rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    _rec.onstop = () => { _stream.getTracks().forEach(t => t.stop()); clearInterval(_tick); st.blob = new Blob(chunks, { type: _rec.mimeType || 'video/webm' }); st.preview = URL.createObjectURL(st.blob); drawStation(); };
    _rec.start(); let left = 30; $('#st_rec').hidden = false;
    $('#st_btns').innerHTML = `<button class="btn btn-danger" data-act="vid-stop">■ Stop</button>`;
    _tick = setInterval(() => { left--; const t = $('#st_t'); if (t) t.textContent = left; if (left <= 0) stopRecording(); }, 1000);
  } catch (e) { toast('Camera or microphone permission was denied.'); }
}
function stopRecording() { if (_rec && _rec.state !== 'inactive') _rec.stop(); }

/* ---- Public album (guests see approved items only) ---- */
function viewAlbum(id) {
  const ev = DB.event(id);
  if (!ev) return { html: `<div class="page-pad center"><div class="container"><h2>Album not found</h2><a class="btn btn-gold" href="#/">Go home</a></div></div>` };
  const items = DB.approvedSubs(id);
  return { html: `<div class="album-hero"><div class="container"><span class="kicker" style="color:var(--gold-2)">${esc(ev.type)} · ${fmtDate(ev.date)}</span><h1>${esc(ev.albumTitle || ev.title)}</h1><p>${esc(ev.albumNote || '')}</p>
    <p style="font-size:1rem;font-style:normal;font-family:var(--sans);margin-top:18px">${items.length} approved memories</p><a class="btn btn-gold" style="margin-top:18px" href="#/station/${ev.id}">+ Add a memory</a></div></div>
    <section class="dash" style="padding:50px 0"><div class="container">${items.length ? `<div class="mgrid">${items.map(s => mediaCard(s)).join('')}</div>` : `<div class="empty">No approved memories yet. Check back soon!</div>`}</div></section>`,
    mount: root => hydrateMedia(root) };
}

/* ---- Login ---- */
const G_ICON = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
const F_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M16.7 15.4l.5-3.4h-3.3V9.8c0-.9.5-1.8 1.9-1.8h1.5V5.1S15.9 4.9 14.6 4.9c-2.7 0-4.4 1.6-4.4 4.6V12H7.2v3.4h3V24h3.7v-8.6h2.8z"/></svg>';
const EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const pwField = (id, label, auto) => `<label class="f" for="${id}">${label}</label><div class="pw"><input id="${id}" type="password" autocomplete="${auto}" placeholder="••••••••"><button type="button" class="eye" data-act="pw" data-t="${id}" aria-label="Show or hide password">${EYE}</button></div>`;
const socialBtns = verb => `<div class="social"><button type="button" class="soc g" data-act="social" data-p="google">${G_ICON}<span>${verb} with Google</span></button><button type="button" class="soc fb" data-act="social" data-p="facebook">${F_ICON}<span>${verb} with Facebook</span></button></div><div class="or"><span>or use your email</span></div>`;

function viewLogin() {
  return { bare: false, html: `<div class="auth-wrap"><div class="auth-side"><div class="ph-shade"></div><div class="auth-side-in">
      <div style="width:58px">${logo('gl')}</div><h2>Every guest.<br>Every memory.<br>One private album.</h2>
      <ul><li>📸 Guests add photos, videos and wishes from a QR code</li><li>🔒 Private by default, you approve what appears</li><li>🎁 Finished album delivered to you</li></ul></div></div>
    <div class="auth-main"><div class="login-card auth-card">
      <div class="auth-tabs" role="tablist"><button class="on" role="tab" data-act="auth-tab" data-t="login">Log in</button><button role="tab" data-act="auth-tab" data-t="signup">Sign up</button><i></i></div>
      <div class="auth-panel on" id="ap-login"><h2>Welcome back</h2><p class="muted">Log in to manage your events and albums.</p>${socialBtns('Continue')}
        <form data-form="login" novalidate><label class="f" for="l_e">Email</label><input id="l_e" type="email" autocomplete="username" placeholder="you@example.com"><div style="height:12px"></div>${pwField('l_p', 'Password', 'current-password')}
        <div class="err" id="l_err" style="display:none;margin:8px 0">Incorrect email or password</div><div style="height:16px"></div><button class="btn btn-gold" style="width:100%">Log in</button></form>
        <p class="switch">New here? <a href="#" data-act="auth-tab" data-t="signup">Create an account</a></p>
        <details class="demo-box"><summary>Demo accounts (tap to fill)</summary><button data-act="fill" data-e="admin@memoryvault.com" data-p="admin123">🛠 Admin · admin@memoryvault.com</button><button data-act="fill" data-e="ama@example.com" data-p="ama123">🎂 Organiser · ama@example.com</button><button data-act="fill" data-e="kofi@example.com" data-p="kofi123">💍 Organiser · kofi@example.com</button></details></div>
      <div class="auth-panel" id="ap-signup"><h2>Create your account</h2><p class="muted">Free to join. Book events and manage your albums.</p>${socialBtns('Sign up')}
        <form data-form="signup" novalidate><label class="f" for="s_n">Full name</label><input id="s_n" type="text" autocomplete="name" placeholder="Ama Owusu"><div style="height:12px"></div>
        <label class="f" for="s_e">Email</label><input id="s_e" type="email" autocomplete="email" placeholder="you@example.com"><div style="height:12px"></div>
        ${pwField('s_p', 'Password (6+ characters)', 'new-password')}<div style="height:12px"></div>${pwField('s_p2', 'Confirm password', 'new-password')}
        <label class="chk"><input type="checkbox" id="s_t"> <span>I agree to the terms and to Memory Vault storing my details to run my account.</span></label>
        <div class="err" id="s_err" style="display:none;margin:8px 0"></div><button class="btn btn-gold" style="width:100%">Create account</button></form>
        <p class="switch">Already have an account? <a href="#" data-act="auth-tab" data-t="login">Log in</a></p></div>
    </div></div></div>` };
}

/* ---- Social sign-in (real if keys are set in js/config.js, otherwise a clearly-labelled demo) ---- */
const loadScript = src => new Promise((ok, no) => { if ([...document.scripts].some(s => s.src === src)) return ok(); const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); });
async function socialProfile(provider) {
  const c = window.MV_CONFIG || {};
  if (provider === 'google' && c.googleClientId) {
    await loadScript('https://accounts.google.com/gsi/client');
    return new Promise((res, rej) => google.accounts.oauth2.initTokenClient({ client_id: c.googleClientId, scope: 'openid email profile', error_callback: rej,
      callback: async r => { if (r.error) return rej(r); try { const p = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + r.access_token } })).json(); res({ email: p.email, name: p.name || p.email }); } catch (x) { rej(x); } } }).requestAccessToken());
  }
  if (provider === 'facebook' && c.facebookAppId) {
    await loadScript('https://connect.facebook.net/en_US/sdk.js'); FB.init({ appId: c.facebookAppId, version: 'v19.0', cookie: true, xfbml: false });
    return new Promise((res, rej) => FB.login(r => { if (!r.authResponse) return rej(new Error('cancelled')); FB.api('/me', { fields: 'name,email' }, p => p.email ? res({ email: p.email, name: p.name || p.email }) : rej(new Error('no-email'))); }, { scope: 'public_profile,email' }));
  }
  return new Promise(res => { // demo picker
    const name = provider === 'google' ? 'Google' : 'Facebook', box = document.createElement('div'); box.className = 'lightbox auth-modal';
    box.innerHTML = `<form class="login-card" style="max-width:380px"><div class="center"><div class="soc-ico">${provider === 'google' ? G_ICON : F_ICON}</div><h3 style="margin:8px 0 2px">Continue with ${name}</h3><p class="muted" style="font-size:.85rem">Demo mode: nothing is sent to ${name}. Add your ${name} key in <b>js/config.js</b> to enable real sign-in.</p></div>
      <label class="f" for="d_n">Name</label><input id="d_n" type="text" value="Demo User"><div style="height:10px"></div><label class="f" for="d_e">${name} email</label><input id="d_e" type="email" value="demo.user@${provider === 'google' ? 'gmail' : 'facebook'}.com"><div style="height:16px"></div>
      <button class="btn btn-gold" style="width:100%">Continue</button><button type="button" class="btn btn-ghost" style="width:100%;margin-top:8px" data-x>Cancel</button></form>`;
    document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.dataset.x !== undefined) { box.remove(); res(null); } };
    box.querySelector('form').onsubmit = e => { e.preventDefault(); const em = $('#d_e').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Enter a valid email'); const nm = $('#d_n').value.trim() || em; box.remove(); res({ email: em, name: nm }); };
  });
}
async function socialSignIn(provider) {
  let p; try { p = await socialProfile(provider); } catch (x) { return toast(x && x.message === 'no-email' ? 'That account did not share an email address' : 'Sign-in was cancelled or blocked'); }
  if (!p) return;
  const d = DB.data(); let u = d.users.find(x => x.email === p.email.toLowerCase());
  if (!u) { u = { email: p.email.toLowerCase(), password: null, name: p.name, role: 'organiser', provider }; d.users.push(u); DB.save(); }
  setSession(u.email); go(u.role === 'admin' ? '#/admin' : '#/organiser'); toast('Welcome, ' + u.name.split(' ')[0] + '!');
}

/* ---- Organiser dashboard ---- */
let org = { eventId: null, filter: 'all' };
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
const daysTo = d => Math.ceil((new Date(d + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5);
function viewOrganiser() {
  migratePay();
  const u = getUser(); if (!u) { go('#/login'); return { html: '' }; }
  if (u.role === 'admin') { go('#/admin'); return { html: '' }; }
  const d = DB.data(), evs = d.events.filter(e => e.ownerEmail === u.email), myBk = d.bookings.filter(b => b.userEmail === u.email || (b.email || '').toLowerCase() === u.email).sort((x, y) => y.createdAt - x.createdAt);
  if (evs.length && !evs.find(e => e.id === org.eventId)) org.eventId = evs[0].id;
  const ev = evs.length ? DB.event(org.eventId) : null, all = ev ? DB.eventSubs(ev.id) : [], cnt = s => all.filter(x => x.status === s).length;
  const pend = cnt('pending'), first = u.name.split(' ')[0], dl = ev ? daysTo(ev.date) : null, list = u.wishlist || [];
  const cd = dl === null ? '' : dl > 0 ? `${dl} day${dl > 1 ? 's' : ''} to go` : dl === 0 ? 'It is today! 🎉' : 'Event complete';
  const shown = org.filter === 'all' ? all : all.filter(s => s.status === org.filter);
  const wishes = all.filter(s => s.type === 'wish').slice(0, 4);
  const attn = [];
  if (pend) attn.push(['⏳', `<b>${pend} ${pend > 1 ? 'memories are' : 'memory is'} waiting for your approval</b><small>Guests can't see them until you approve.</small>`, `<button class="btn btn-gold btn-sm" data-act="org-review">Review</button>`]);
  if (ev && dl > 0 && dl <= 14) attn.push(['📅', `<b>${esc(ev.title)} is in ${dl} day${dl > 1 ? 's' : ''}</b><small>Share your QR code with guests ahead of time.</small>`, `<button class="btn btn-ghost btn-sm" data-act="scroll-qr">QR code</button>`]);
  if (ev) attn.push([ev.status === 'Delivered' ? '✅' : '🎞️', `<b>Album status: ${ev.status}</b><small>${ev.status === 'Delivered' ? 'Your finished album is ready.' : 'We deliver the edited album after your event.'}</small>`, '']);
  myBk.filter(b => b.status === 'Pending').slice(0, 2).forEach(b => attn.push(['📝', `<b>Booking ${esc(b.id)} is pending</b><small>We'll confirm by phone or WhatsApp soon.</small>`, `<a class="btn btn-ghost btn-sm" href="${waLink('Hello Memory Vault, about my booking ' + b.id)}" target="_blank" rel="noopener">Ask us</a>`]));
  myBk.forEach(b => { const i = payInfo(b); if (b.status === 'Completed') return;
    if (!i.paid) attn.push(['💳', `<b>Deposit due: ${money(i.next)}</b><small>Pay 50% to secure ${esc(b.eventType)} on ${fmtDate(b.date)}.</small>`, `<button class="btn btn-gold btn-sm" data-act="pay" data-id="${b.id}">Pay now</button>`]);
    else if (i.balance) attn.push(['💰', `<b>Balance of ${money(i.balance)} due</b><small>For ${esc(b.eventType)} on ${fmtDate(b.date)}. Deposit already received.</small>`, `<button class="btn btn-ghost btn-sm" data-act="pay" data-id="${b.id}">Pay balance</button>`]); });
  if (!ev && !myBk.length) attn.push(['👋', `<b>Welcome to Memory Vault</b><small>Book your first event to unlock your guest QR code and album.</small>`, `<a class="btn btn-gold btn-sm" href="#/book">Book now</a>`]);
  if (!attn.length || (!pend && attn.length === 1 && ev)) attn.push(['✅', `<b>You're all caught up</b><small>Nothing needs your approval right now.</small>`, '']);
  const bookingsPanel = `<div class="panel-w"><h3>🧾 My bookings</h3>${myBk.length ? myBk.map(b => `<div class="bk-row"><div><b>${esc(b.eventType)}</b><small>${pkgById(b.package).name} · ${fmtDate(b.date)}</small></div><div class="bk-st"><span class="status s-${b.status}">${b.status}</span>${payBadge(b)}</div>${payButtons(b)}</div>`).join('') : `<p class="muted">No bookings yet.</p>`}<a class="btn btn-ghost btn-sm" href="#/book" style="margin-top:10px">+ New booking</a>
    <form data-form="claim" class="claim"><label class="f" for="c_ref">Booked with a different email? Add it with your booking reference</label><div class="wl-form"><input id="c_ref" type="text" placeholder="e.g. MV-ABC123" autocapitalize="characters"><button class="btn btn-navy btn-sm">Add</button></div></form></div>`;
  const wishPanel = `<div class="panel-w wl"><h3>💝 My wishlist <small>${list.filter(w => w.done).length}/${list.length}</small></h3><p class="muted">Ideas and add-ons for your event. Send the list and we'll quote you.</p>
    <div class="chips">${ADDONS.filter(x => !list.some(w => w.text === x)).map(x => `<button class="chip" data-act="wl-add" data-t="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>
    <form data-form="wish" class="wl-form"><input id="w_t" type="text" maxlength="80" placeholder="Add your own wish…" aria-label="New wishlist item"><button class="btn btn-gold btn-sm">Add</button></form>
    <ul class="wl-list">${list.map(w => `<li class="${w.done ? 'done' : ''}"><button class="tick" data-act="wl-tog" data-id="${w.id}" aria-label="Mark done">${w.done ? '✓' : ''}</button><span>${esc(w.text)}</span><button class="x" data-act="wl-del" data-id="${w.id}" aria-label="Remove">×</button></li>`).join('') || `<li class="muted">Nothing yet. Tap an idea above.</li>`}</ul>
    ${list.length ? `<button class="btn btn-ghost btn-sm" data-act="wl-send">💬 Send wishlist on WhatsApp</button>` : ''}</div>`;
  const qrPanel = ev ? `<div class="panel-w center" id="qr"><h3>Guest memory station</h3><p class="muted">Guests scan this to add photos, videos and wishes.</p><div class="qr-box"><div class="qr" id="qrS" data-text="${stationUrl(ev.id)}"></div></div>
      <div class="linkbox"><input readonly value="${stationUrl(ev.id)}" aria-label="Station link"><button class="btn btn-navy btn-sm" data-act="copy" data-text="${stationUrl(ev.id)}">Copy</button></div><button class="btn btn-ghost btn-sm" style="margin-top:12px" data-act="dlqr" data-target="qrS" data-name="${ev.id}-station">⬇ Download QR</button></div>
    <div class="panel-w center"><h3>Finished album</h3><p class="muted">Only approved items appear.</p><div class="qr-box"><div class="qr" id="qrA" data-text="${albumUrl(ev.id)}"></div></div>
      <div class="linkbox"><input readonly value="${albumUrl(ev.id)}" aria-label="Album link"><button class="btn btn-navy btn-sm" data-act="copy" data-text="${albumUrl(ev.id)}">Copy</button></div>
      <div class="row" style="margin-top:12px"><a class="btn btn-gold btn-sm" href="#/album/${ev.id}">Open album</a><button class="btn btn-ghost btn-sm" data-act="dlwishes" data-id="${ev.id}">⬇ Wishes</button><button class="btn btn-ghost btn-sm" data-act="dlphotos" data-id="${ev.id}">⬇ Photos</button></div></div>` : '';
  const main = ev ? `
    <div class="kpis"><div class="kpi"><b data-count="${all.length}">0</b><span>Total memories</span></div><div class="kpi"><b data-count="${cnt('approved')}">0</b><span>Approved</span></div><div class="kpi ${pend ? 'hot' : ''}"><b data-count="${pend}">0</b><span>Pending approval</span></div><div class="kpi"><b data-count="${cnt('hidden')}">0</b><span>Hidden</span></div></div>
    <div class="panel-w"><h3>💬 Latest messages</h3>${wishes.length ? wishes.map(s => `<div class="msg"><div class="av">${esc((s.guest || '?')[0].toUpperCase())}</div><div class="msg-b"><div class="msg-h"><b>${esc(s.guest)}</b><small>${ago(s.createdAt)}</small>${s.status !== 'approved' ? `<span class="status s-${s.status === 'pending' ? 'Pending' : 'Planned'}">${s.status}</span>` : ''}</div><p>${esc(s.text)}</p>${s.status === 'pending' ? `<div class="row"><button class="btn btn-gold btn-sm" data-act="approve" data-id="${s.id}">Approve</button><button class="btn btn-ghost btn-sm" data-act="hide" data-id="${s.id}">Hide</button></div>` : ''}</div></div>`).join('') : `<p class="muted">No messages yet. Share your QR code and wishes will appear here.</p>`}</div>
    <div class="panel-w" id="memories"><h3>🖼️ All memories</h3><div class="tabs">${['all', 'pending', 'approved', 'hidden'].map(f => `<button class="tab ${org.filter === f ? 'on' : ''}" data-act="org-filter" data-f="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
      ${shown.length ? `<div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${shown.map(s => mediaCard(s, subTools(s, false))).join('')}</div>` : `<div class="empty">Nothing here yet. Share your QR code with guests!</div>`}</div>`
    : `<div class="panel-w center"><h3>Your event isn't set up yet</h3><p class="muted">Once your booking is confirmed we create your event, QR code and album, and they show up right here.</p><a class="btn btn-gold" href="#/book">Book an event</a></div>`;
  return { html: `<div class="dash"><div class="container">
    <div class="od-hero"><div class="od-av">${esc(u.name[0].toUpperCase())}</div><div class="od-t"><span class="kicker">${greet()}</span><h1>${esc(first)} 👋</h1>${ev ? `<p>${esc(ev.title)} · ${fmtDate(ev.date)}</p>` : `<p>Let's plan your first memory station.</p>`}</div>
      ${ev ? `<div class="od-cd"><b>${cd}</b><small>${pkgById(ev.package).name}</small></div>` : ''}</div>
    ${evs.length > 1 ? `<select data-sel="org-event" style="width:auto;margin-bottom:16px">${evs.map(e => `<option value="${e.id}" ${e.id === ev.id ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select>` : ''}
    <div class="panel-w attn"><h3>🔔 Needs your attention</h3>${attn.map(([i, t, b]) => `<div class="attn-i"><span class="attn-ic">${i}</span><div class="attn-t">${t}</div>${b}</div>`).join('')}</div>
    <div class="od-grid"><div>${main}</div><aside>${qrPanel}${wishPanel}${bookingsPanel}</aside></div></div></div>`,
    mount: root => { hydrateMedia(root); renderQRs(root); } };
}

/* ---- Admin panel ---- */
let adm = { tab: 'overview', evFilter: 'all', prefill: null };
function viewAdmin() {
  const u = getUser(); if (!u || u.role !== 'admin') { go('#/login'); return { html: '' }; }
  migratePay();
  const d = DB.data(), paid = d.bookings.filter(b => b.status === 'Confirmed' || b.status === 'Completed');
  const rev = paid.reduce((a, b) => a + pkgById(b.package).price, 0), pipe = d.bookings.filter(b => b.status === 'Pending').reduce((a, b) => a + pkgById(b.package).price, 0);
  let body = '';
  if (adm.tab === 'overview') {
    const byPkg = PACKAGES.map(p => ({ p, v: paid.filter(b => b.package === p.id).length * p.price })), max = Math.max(1, ...byPkg.map(x => x.v));
    body = `<div class="kpis"><div class="kpi hot"><b data-count="${d.bookings.reduce((a, b) => a + payInfo(b).paid, 0)}" data-pre="GH₵">0</b><span>Payments received</span></div><div class="kpi"><b data-count="${rev}" data-pre="GH₵">0</b><span>Revenue (confirmed + completed)</span></div><div class="kpi"><b data-count="${pipe}" data-pre="GH₵">0</b><span>Pending pipeline</span></div><div class="kpi"><b data-count="${d.bookings.length}">0</b><span>Total bookings</span></div><div class="kpi"><b data-count="${d.submissions.length}">0</b><span>Memories collected</span></div></div>
    <div class="two"><div class="panel-w"><h3>Revenue by package</h3>${byPkg.map(x => `<div><div style="display:flex;justify-content:space-between"><span>${x.p.name}</span><b>${money(x.v)}</b></div><div class="bar"><i data-w="${Math.round(x.v / max * 100)}"></i></div></div>`).join('')}</div>
    <div class="panel-w"><h3>Bookings by status</h3>${['Pending', 'Confirmed', 'Completed'].map(s => { const c = d.bookings.filter(b => b.status === s).length; return `<div style="display:flex;justify-content:space-between;align-items:center"><span class="status s-${s}">${s}</span><b>${c}</b></div><div class="bar"><i data-w="${Math.round(c / Math.max(1, d.bookings.length) * 100)}"></i></div>`; }).join('')}
    <button class="btn btn-ghost btn-sm" data-act="reset">↺ Reset demo data</button></div></div>`;
  } else if (adm.tab === 'bookings') {
    body = `<div class="panel-w table-wrap"><table><thead><tr><th>Ref</th><th>Customer</th><th>Event</th><th>Package</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>
    ${d.bookings.map(b => `<tr><td><small>${b.id}</small></td><td><b>${esc(b.name)}</b><br><small class="muted">${esc(b.phone)} · ${esc(b.email)}</small></td><td>${esc(b.eventType)}<br><small class="muted">${fmtDate(b.date)} · ${esc(b.location)}</small></td><td>${pkgById(b.package).name}<br><b>${money(pkgById(b.package).price)}</b></td><td>${payBadge(b)}<br><small class="muted">${money(payInfo(b).paid)} of ${money(payInfo(b).total)}</small></td>
    <td><select data-sel="bk-status" data-id="${b.id}" style="min-height:40px;padding:8px">${['Pending', 'Confirmed', 'Completed'].map(s => `<option ${b.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
    <td>${b.eventId ? '<span class="status s-Live">Event created</span>' : `<button class="btn btn-sm btn-navy" data-act="mk-event" data-id="${b.id}">Create event</button>`}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (adm.tab === 'events') {
    const pf = adm.prefill || {};
    body = `<div class="panel-w"><h3>Create an event</h3><form data-form="event"><div class="fgrid">
      <div><label class="f">Event title *</label><input id="e_title" type="text" required value="${esc(pf.title || '')}"></div><div><label class="f">Celebrant / host *</label><input id="e_cel" type="text" required value="${esc(pf.celebrant || '')}"></div>
      <div><label class="f">Event type</label><select id="e_type">${EVENT_TYPES.map(e => `<option ${pf.type === e.name ? 'selected' : ''}>${e.name}</option>`).join('')}</select></div><div><label class="f">Date *</label><input id="e_date" type="date" required value="${pf.date || ''}"></div>
      <div><label class="f">Location</label><input id="e_loc" type="text" value="${esc(pf.location || '')}"></div><div><label class="f">Organiser email *</label><input id="e_owner" type="email" required value="${esc(pf.email || '')}"></div>
      <div><label class="f">Package</label><select id="e_pkg">${PACKAGES.map(p => `<option value="${p.id}" ${pf.package === p.id ? 'selected' : ''}>${p.name} (${money(p.price)})</option>`).join('')}</select></div><input type="hidden" id="e_bk" value="${pf.bookingId || ''}">
      <div style="display:flex;align-items:flex-end"><button class="btn btn-gold" style="width:100%">Create event + QR code</button></div></div></form></div>
    <div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${d.events.map(ev => `<div class="panel-w center"><h3 style="margin-bottom:2px">${esc(ev.title)}</h3><p class="muted">${fmtDate(ev.date)} · ${esc(ev.ownerEmail)}</p>
      <select data-sel="ev-status" data-id="${ev.id}" style="margin-bottom:10px">${['Planned', 'Live', 'Processing', 'Delivered'].map(s => `<option ${ev.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <div class="qr-box"><div class="qr" id="q_${ev.id}" data-text="${stationUrl(ev.id)}"></div></div><button class="btn btn-ghost btn-sm" data-act="dlqr" data-target="q_${ev.id}" data-name="${ev.id}">⬇ QR</button>
      <div style="text-align:left;margin-top:14px"><label class="f">Album title</label><input type="text" data-album="title" data-id="${ev.id}" value="${esc(ev.albumTitle || '')}"><div style="height:8px"></div><label class="f">Message to guests</label><textarea data-album="note" data-id="${ev.id}" style="min-height:70px">${esc(ev.albumNote || '')}</textarea></div>
      <div class="row" style="margin-top:12px"><button class="btn btn-navy btn-sm" data-act="save-album" data-id="${ev.id}">Save album</button><button class="btn btn-ok btn-sm" data-act="approve-all" data-id="${ev.id}">Approve all</button><a class="btn btn-gold btn-sm" href="#/album/${ev.id}">Open album</a></div></div>`).join('')}</div>`;
  } else {
    const list = adm.evFilter === 'all' ? [...d.submissions].sort((a, b) => b.createdAt - a.createdAt) : DB.eventSubs(adm.evFilter);
    body = `<div style="margin-bottom:16px"><select data-sel="adm-filter" style="width:auto"><option value="all">All events</option>${d.events.map(e => `<option value="${e.id}" ${adm.evFilter === e.id ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select></div>
    ${list.length ? `<div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${list.map(s => mediaCard(s, subTools(s, true))).join('')}</div>` : `<div class="panel-w empty">No uploads yet.</div>`}`;
  }
  return { html: `<div class="dash"><div class="container"><div class="dash-head"><div><span class="kicker">Admin panel</span><h1 style="font-size:2.6rem;margin:0">Memory Vault control room</h1></div></div>
    <div class="tabs">${[['overview', '📊 Overview'], ['bookings', '📅 Bookings'], ['events', '🎉 Events & albums'], ['content', '🖼 Content review']].map(t => `<button class="tab ${adm.tab === t[0] ? 'on' : ''}" data-act="adm-tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>${body}</div></div>`,
    mount: root => { hydrateMedia(root); renderQRs(root); } };
}

/* ------------------------- 4. events & routing ------------------------- */
/* ---- In-app history tracking (powers the Back buttons) ---- */
let curI = 0, _skipCount = false;
// go(): navigate WITHOUT adding a history entry (used for redirects so Back never gets trapped)
function go(h) { _skipCount = true; location.replace(baseUrl() + h); }
function trackHistory() {
  if (_skipCount) { _skipCount = false; try { history.replaceState({ i: curI }, ''); } catch (e) {} return; }
  const st = history.state;
  if (st && typeof st.i === 'number') curI = st.i;                      // back / forward to a known entry
  else { curI += 1; try { history.replaceState({ i: curI }, ''); } catch (e) {} }   // brand-new entry
}
const routes = [[/^\/?$/, viewHome], [/^\/how$/, viewHow], [/^\/services$/, viewServices], [/^\/packages$/, viewPackages], [/^\/faq$/, viewFaq], [/^\/contact$/, viewContact], [/^\/search$/, viewSearch], [/^\/book$/, viewBook], [/^\/station\/([\w-]+)$/, viewStation], [/^\/album\/([\w-]+)$/, viewAlbum], [/^\/login$/, viewLogin], [/^\/organiser$/, viewOrganiser], [/^\/admin$/, viewAdmin]];

function route(keep) {
  const [path, qs] = (location.hash.slice(1) || '/').split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
  stopRecording();
  let view = { html: `<div class="page-pad center"><div class="container"><h1>404</h1><p>Page not found.</p><a class="btn btn-gold" href="#/">Go home</a></div></div>` };
  for (const [re, fn] of routes) { const m = path.match(re); if (m) { view = fn(m[1] || q, q); break; } }
  const y = scrollY, app = $('#app'); app.innerHTML = view.html; app.style.animation = keep ? 'none' : '';
  $('#nav').style.display = $('#footer').style.display = view.bare ? 'none' : '';
  if (!view.bare) { renderNav(); renderFooter(); }
  initFx(app); addMore(app); if (view.mount) view.mount(app, q);
  if (keep) scrollTo(0, y); else if (!q.s) scrollTo(0, 0);
  else setTimeout(() => { const t = document.getElementById(q.s); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 2200); } }, 350);
}
/* "More" buttons: on phones, long cards show a short preview and expand on tap */
function addMore(root) {
  root.querySelectorAll('.card, .quote, .pkg, .tl-card').forEach(c => {
    if (c.querySelector('.more-btn')) return;
    const p = c.querySelector('p'), ul = c.querySelector('ul'), long = (p && p.textContent.length > 80) || (ul && ul.children.length > 3);
    if (!long) return;
    c.classList.add('collapsible');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'more-btn'; b.dataset.act = 'more'; b.setAttribute('aria-expanded', 'false'); b.textContent = 'More ▾';
    if (c.classList.contains('quote')) p.after(b); else if (ul) ul.after(b); else p.after(b);
  });
}
const refresh = () => route(true);
addEventListener('hashchange', () => { trackHistory(); route(); });

document.addEventListener('click', async e => {
  // ripple on buttons
  const btn = e.target.closest('.btn'); if (btn) { const r = btn.getBoundingClientRect(), s = Math.max(r.width, r.height), i = document.createElement('i'); i.className = 'ripple'; i.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; btn.appendChild(i); setTimeout(() => i.remove(), 700); }
  // lightbox
  const lb = e.target.closest('[data-lb]');
  if (lb && !e.target.closest('button')) {
    const el = lb.querySelector('img,video'), box = document.createElement('div'); box.className = 'lightbox';
    if (lb.dataset.lb === 'photo' && el) box.innerHTML = `<img src="${el.src}" alt="">`;
    else if (lb.dataset.lb === 'video' && el) box.innerHTML = `<video src="${el.src}" controls autoplay playsinline></video>`;
    else box.innerHTML = `<div class="mcard wish" style="aspect-ratio:auto;padding:36px;cursor:default;max-width:520px"><q style="font-size:1.7rem;-webkit-line-clamp:unset">${lb.querySelector('q')?.innerHTML || ''}</q><div class="cap" style="margin-top:16px">${lb.querySelector('.cap')?.innerHTML || ''}</div></div>`;
    box.onclick = ev => { if (ev.target === box || ev.target.tagName !== 'VIDEO') box.remove(); }; document.body.appendChild(box); return;
  }
  const a = e.target.closest('[data-act]'); if (!a) { if (e.target.closest('#navLinks a')) $('#navLinks').classList.remove('open'); else if (!e.target.closest('.nav-actions')) $('#navLinks')?.classList.remove('open'); return; }
  const act = a.dataset.act, id = a.dataset.id, d = DB.data(), sub = () => d.submissions.find(s => s.id === id);
  
  switch (act) {
    case 'top': e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'burger': { const nl = $('#navLinks'); nl.classList.toggle('open'); const on = nl.classList.contains('open'); a.classList.toggle('on', on); a.setAttribute('aria-expanded', on); a.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); break; }
    case 'logout': setSession(null); renderNav(); toast('Logged out'); break;
    case 'auth-tab': { e.preventDefault(); const t = a.dataset.t; $$('.auth-panel').forEach(p => p.classList.toggle('on', p.id === 'ap-' + t)); $$('.auth-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('.auth-tabs').dataset.on = t; break; }
    case 'pw': { const i = $('#' + a.dataset.t); i.type = i.type === 'password' ? 'text' : 'password'; a.classList.toggle('on', i.type === 'text'); break; }
    case 'social': socialSignIn(a.dataset.p); break;
    case 'pay': openPay(id, a.closest('#payBox') ? () => { const bb = DB.data().bookings.find(x => x.id === id), el = $('#payBox'); if (el) el.innerHTML = payBoxInner(bb); } : null); break;
    case 'receipt': openReceipt(id); break;
    case 'scroll-qr': $('#qr')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
    case 'more': { const c = a.closest('.collapsible'), on = c.classList.toggle('open'); a.textContent = on ? 'Less ▴' : 'More ▾'; a.setAttribute('aria-expanded', on); if (on) setTimeout(() => c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); break; }
    case 'org-review': org.filter = 'pending'; refresh(); setTimeout(() => $('#memories')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); break;
    case 'wl-add': case 'wl-tog': case 'wl-del': case 'wl-send': {
      const me = getUser(); if (!me) break; me.wishlist = me.wishlist || [];
      if (act === 'wl-add') me.wishlist.push({ id: 'W' + Math.random().toString(36).slice(2, 8), text: a.dataset.t, done: false });
      if (act === 'wl-tog') { const w = me.wishlist.find(x => x.id === id); if (w) w.done = !w.done; }
      if (act === 'wl-del') me.wishlist = me.wishlist.filter(x => x.id !== id);
      if (act === 'wl-send') { window.open(waLink(`Hello Memory Vault, I'm ${me.name}. My wishlist for my event:\n` + me.wishlist.map(w => '- ' + w.text).join('\n')), '_blank'); break; }
      DB.save(); refresh(); break;
    }
    case 'fill': $('#l_e').value = a.dataset.e; $('#l_p').value = a.dataset.p; break;
    case 'copy': try { await navigator.clipboard.writeText(a.dataset.text); toast('Link copied ✓'); } catch (x) { toast('Copy failed. Select the link and copy manually.'); } break;
    case 'dlqr': { const c = $('#' + a.dataset.target + ' canvas, #' + a.dataset.target + ' img'); if (!c) return toast('QR not ready'); const l = document.createElement('a'); l.href = c.toDataURL ? c.toDataURL('image/png') : c.src; l.download = a.dataset.name + '-qr.png'; l.click(); break; }
    // station
    case 'st-go': st.step = a.dataset.step; st.blob = null; drawStation(); break;
    case 'st-home': st.step = 'home'; st.blob = null; drawStation(); break;
    case 'pick-file': $('#st_file').click(); break;
    case 'vid-start': startRecording(); break;
    case 'vid-stop': stopRecording(); break;
    case 'vid-retake': st.blob = null; drawStation(); break;
    // moderation
    case 'approve': sub().status = 'approved'; DB.save(); refresh(); break;
    case 'hide': sub().status = 'hidden'; DB.save(); refresh(); break;
    case 'del': if (confirm('Delete this memory permanently?')) { const s = sub(); if (s.mid) Media.del(s.mid); d.submissions = d.submissions.filter(x => x.id !== id); DB.save(); refresh(); } break;
    case 'approve-all': DB.eventSubs(id).forEach(s => s.status = 'approved'); DB.save(); toast('All memories approved'); refresh(); break;
    case 'org-filter': org.filter = a.dataset.f; refresh(); break;
    case 'adm-tab': adm.tab = a.dataset.t; if (adm.tab !== 'events') adm.prefill = null; refresh(); break;
    case 'reset': if (confirm('Reset all demo data? This removes your changes and uploads.')) { DB.reset(); toast('Demo data reset'); refresh(); } break;
    case 'save-album': { const ev = DB.event(id); ev.albumTitle = $(`[data-album=title][data-id="${id}"]`).value; ev.albumNote = $(`[data-album=note][data-id="${id}"]`).value; DB.save(); toast('Album saved ✓'); break; }
    case 'mk-event': { const b = d.bookings.find(x => x.id === id); adm.prefill = { title: b.eventType + ' · ' + b.name, celebrant: b.name, type: b.eventType, date: b.date, location: b.location, email: b.userEmail || b.email, package: b.package, bookingId: b.id }; adm.tab = 'events'; refresh(); break; }
    case 'dlwishes': { const ev = DB.event(id), t = DB.approvedSubs(id).filter(s => s.type === 'wish').map(s => `"${s.text}"\n  - ${s.guest}\n`).join('\n'); const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([`${ev.title}: guest wishes\n\n${t || '(no approved wishes yet)'}`], { type: 'text/plain' })); l.download = ev.id + '-wishes.txt'; l.click(); break; }
    case 'dlphotos': { const ps = DB.approvedSubs(id).filter(s => s.type === 'photo'); if (!ps.length) return toast('No approved photos yet'); let i = 0; for (const s of ps) { const l = document.createElement('a'); l.href = s.src || URL.createObjectURL(await Media.get(s.mid)); l.download = `${id}-photo-${++i}.${s.src ? 'svg' : 'jpg'}`; l.click(); await new Promise(r => setTimeout(r, 250)); } break; }
  }
});

document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'), bf = e.target.closest('#bookForm'); if (!f && !bf) return; e.preventDefault();
  if (bf) return submitBooking();
  const kind = f.dataset.form, d = DB.data();
  if (kind === 'contact') {
    const n = $('#cn').value.trim(), m = $('#cm').value.trim(); $('#cn').classList.toggle('invalid', !n); $('#cm').classList.toggle('invalid', !m); if (!n || !m) return toast('Please enter your name and message');
    const text = `Hello Memory Vault, my name is ${n}. Event: ${$('#ct').value}. ${m}`, via = e.submitter?.dataset.via;
    window.open(via === 'mail' ? `mailto:${CONTACT.email}?subject=${encodeURIComponent('Enquiry from ' + n)}&body=${encodeURIComponent(text)}` : waLink(text), '_blank'); toast('Opening ' + (via === 'mail' ? 'your email app' : 'WhatsApp') + '...');
  }
  if (kind === 'claim') {
    const me = getUser(), ref = $('#c_ref').value.trim().toUpperCase(); if (!me || !ref) return;
    const bk = d.bookings.find(x => String(x.id).toUpperCase() === ref);
    if (!bk) return toast('No booking found with that reference');
    if (bk.userEmail && bk.userEmail !== me.email) return toast('That booking belongs to another account');
    bk.userEmail = me.email; DB.save(); toast('Booking ' + bk.id + ' added to your dashboard'); refresh(); return;
  }
  if (kind === 'wish') {
    const t = $('#w_t').value.trim(), me = getUser(); if (!t || !me) return;
    me.wishlist = me.wishlist || []; me.wishlist.push({ id: 'W' + Math.random().toString(36).slice(2, 8), text: t, done: false }); DB.save(); refresh(); return;
  }
  if (kind === 'signup') {
    const n = $('#s_n').value.trim(), em = $('#s_e').value.trim().toLowerCase(), p1 = $('#s_p').value, p2 = $('#s_p2').value, er = $('#s_err');
    const bad = !n ? 'Please enter your name' : !/^\S+@\S+\.\S+$/.test(em) ? 'Enter a valid email address' : p1.length < 6 ? 'Password must be at least 6 characters' : p1 !== p2 ? 'Passwords do not match' : !$('#s_t').checked ? 'Please agree to the terms to continue' : d.users.find(x => x.email === em) ? 'An account with this email already exists. Try logging in.' : '';
    if (bad) { er.textContent = bad; er.style.display = 'block'; return; }
    d.users.push({ email: em, password: p1, name: n, role: 'organiser' }); DB.save(); setSession(em); go('#/organiser'); toast('Account created. Welcome, ' + n.split(' ')[0] + '!'); return;
  }
  if (kind === 'login') {
    const email = $('#l_e').value.trim().toLowerCase(), u = d.users.find(x => x.email === email && x.password === $('#l_p').value);
    if (!u) { $('#l_err').style.display = 'block'; $('#l_p').classList.add('invalid'); return; }
    setSession(u.email); go(u.role === 'admin' ? '#/admin' : '#/organiser'); toast('Welcome, ' + u.name.split(' ')[0] + '!');
  }
  if (kind === 'event') {
    const g = id => $('#' + id).value.trim(), owner = g('e_owner').toLowerCase(); if (!g('e_title') || !g('e_cel') || !g('e_date') || !owner) return toast('Please fill the required fields');
    const ev = { id: 'EV-' + Math.random().toString(36).slice(2, 7).toUpperCase(), title: g('e_title'), celebrant: g('e_cel'), type: g('e_type'), date: g('e_date'), location: g('e_loc'), ownerEmail: owner, package: g('e_pkg'), status: 'Planned', albumTitle: g('e_title'), albumNote: '' };
    d.events.push(ev); let msg = 'Event created ✓';
    if (!d.users.find(u => u.email === owner)) { d.users.push({ email: owner, password: 'memory123', name: g('e_cel'), role: 'organiser' }); msg += ` Organiser login: ${owner} / memory123`; }
    const b = d.bookings.find(x => x.id === g('e_bk')); if (b) { b.eventId = ev.id; if (b.status === 'Pending') b.status = 'Confirmed'; }
    adm.prefill = null; DB.save(); toast(msg); refresh();
  }
});

document.addEventListener('change', e => {
  const s = e.target.closest('[data-sel]'); if (!s) return; const d = DB.data(), v = s.value, id = s.dataset.id;
  switch (s.dataset.sel) {
    case 'org-event': org.eventId = v; org.filter = 'all'; refresh(); break;
    case 'adm-filter': adm.evFilter = v; refresh(); break;
    case 'bk-status': d.bookings.find(b => b.id === id).status = v; DB.save(); toast('Booking marked ' + v); refresh(); break;
    case 'ev-status': DB.event(id).status = v; DB.save(); toast('Event status: ' + v); break;
  }
});

/* ------------------------- 5. boot ------------------------- */
function boot() {
  DB.data();
  const sp = $('#splash'), played = (() => { try { return sessionStorage.getItem('mv_splash'); } catch (e) { return 1; } })();
  if (played || /station|album/.test(location.hash)) sp.classList.add('gone');   // guests skip the intro
  else { $('#splashLogo').innerHTML = logo('gsp'); requestAnimationFrame(() => sp.classList.add('open')); setTimeout(() => sp.classList.add('gone'), 2800); try { sessionStorage.setItem('mv_splash', 1); } catch (e) {} }
  try { history.replaceState({ i: 0 }, ''); } catch (e) {}
  route();
}
boot();
