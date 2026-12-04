/* =========================================================
   Memory Vault — public pages, navigation, search, footer
   (loaded BEFORE app.js; helpers like $, esc, logo come from app.js
   and are only used at call time)
   ========================================================= */

/* ---- Business contact details: change them here, they update everywhere ---- */
const CONTACT = {
  phoneDisplay: '0257 012 599',
  phoneTel: '+233257012599',          // for tel: links
  whatsapp: '233257012599',           // for wa.me links
  email: 'hellomemoryvailt@gmail.com',
  location: 'Accra, Ghana'
};
const waLink = (msg = 'Hello Memory Vault, I would like to know more about your services.') => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`;

const FAQS = [
  ['How does Memory Vault work at my event?', 'We set up a branded memory station with a camera, tablet and lighting. Guests take photos, record short video messages and write wishes. Afterwards we organise and edit everything and send you a private album.'],
  ['Do guests need to download an app?', 'No. Guests scan a QR code with their phone camera and a web page opens straight away. No login and no app.'],
  ['Who can see our memories?', 'Only you, by default. You approve what is shared, and guests can only open the items you have approved.'],
  ['How much does it cost?', 'Packages start at GH₵200. Prices may be adjusted for large events, longer working hours, additional equipment and special requests. Add-ons are quoted on request.'],
  ['How long until we receive our album?', 'After your event our team organises the photographs, edits videos where necessary and compiles the written messages. You then receive a private digital album or download link.'],
  ['Can we get printed photographs?', 'Yes. Printed photographs, personalised digital albums, video editing and extended digital storage are available as add-ons.'],
  ['Where do you operate?', 'We start in Accra and travel to event venues. We plan to expand to other parts of Ghana.'],
  ['How do I book?', 'Use the Book page, or message us on WhatsApp. We will discuss your event date, location, expected guests, services and payment arrangements.']
];
const SERVICES = [
  ['📖', 'Digital Guestbook', 'Guests leave heartfelt written messages, wishes, appreciation notes and personal comments for the celebrant or organiser.', ['Written wishes and notes', 'Compiled into a keepsake', 'Perfect for birthdays and weddings']],
  ['🎥', 'Video Memories', 'Guests record short video messages expressing their wishes, appreciation and experiences.', ['Short, 30-second clips', 'Voices and laughter preserved', 'Edited where necessary']],
  ['📷', 'Digital Photography', 'A dedicated photography station where guests take memorable pictures and become part of the story.', ['Camera, tablet and lighting', 'Guests snap their own moments', 'Backdrop and decorations']],
  ['🗂️', 'Memory Collection', 'All messages and photographs collected during the event are organised into one digital album.', ['Photos arranged', 'Messages compiled', 'No chasing guests for pictures']],
  ['📱', 'QR Memory Access', 'Guests scan a QR code to access approved event memories through a private digital platform.', ['No app or login', 'Only approved items visible', 'Private and secure']],
  ['🎬', 'Highlight Videos', 'Special moments from the event are compiled into a short video that can be shared with the organiser.', ['Best moments in one film', 'Easy to share', 'Great for social media']]
];
const STEPS = [
  ['Book', '📅', 'Choose a package and tell us about your event.', 'The organiser contacts Memory Vault and books the preferred package.', ['Event date and location', 'Expected number of guests', 'Required services', 'Payment arrangements']],
  ['Setup', '🛠️', 'We install the memory station at your venue.', 'Our team installs the memory station before guests arrive.', ['Camera, tablet and laptop', 'Lighting and microphone', 'Internet and cloud storage', 'Backdrop and decorations']],
  ['Participate', '🎉', 'Guests snap, record and write their wishes.', 'Guests visit the station and actively create the memories of your event.', ['Take memorable photographs', 'Record short video messages', 'Write wishes and personal notes']],
  ['Process', '✨', 'We organise and edit every memory.', 'The team organises and edits the collected content after the event.', ['Photographs arranged', 'Videos edited where necessary', 'Written messages compiled']],
  ['Deliver', '🎁', 'You receive a private album and download link.', 'The organiser receives the finished memories digitally.', ['Private digital album', 'Download link', 'Approved QR code for authorised guests']]
];
// Which services each package includes (suggested contents; edit to match your final plan)
const PKG_MATRIX = [
  ['Digital guestbook station', [1, 1, 1, 1]], ['Guest photo booth', [1, 1, 1, 1]], ['Private digital album', [1, 1, 1, 1]],
  ['Written wishes compiled', [0, 1, 1, 1]], ['QR memory access for guests', [0, 1, 1, 1]], ['Guest video messages', [0, 0, 1, 1]],
  ['Highlight video', [0, 0, 1, 1]], ['Branded memory station', [0, 0, 0, 1]], ['Extended coverage & storage', [0, 0, 0, 1]]
];
const QUOTES = [['A', 'Ama O.', 'Birthday host', 'Guests loved leaving messages. Reading them the next day made me cry happy tears.'], ['K', 'Kofi A.', 'Groom', 'We got all the video wishes in one place. It was the best part of our wedding album.'], ['G', 'Grace N.', 'Church coordinator', 'So simple for our members. No app, just scan and share.']];

/* ------------------------- Navigation ------------------------- */
const NAV = [['/', 'Home'], ['/how', 'How it works'], ['/services', 'Services'], ['/packages', 'Packages'], ['/faq', 'FAQ'], ['/contact', 'Contact']];
const curPath = () => '/' + ((location.hash.slice(1) || '/').split('?')[0].replace(/^\//, '').split('/')[0]);

function renderNav() {
  const u = getUser(), cp = curPath();
  const initial = u ? esc(u.name[0].toUpperCase()) : '';
  $('#nav').innerHTML = `<nav class="nav" id="navbar"><div class="container nav-row">
    <a class="brand" href="#/">${logo('gn')}<span>Memory Vault</span></a>
    <div class="nav-links" id="navLinks">
      ${NAV.map(([p, t]) => `<a href="#${p}" class="${cp === p ? 'active' : ''}">${t}</a>`).join('')}
    </div>
    <div class="nav-actions">
      <button class="icon-btn search-toggle" data-act="search-toggle" aria-label="Search">🔍</button>
      <div class="nav-search" id="navSearch"><span class="s-ico">🔍</span><input id="searchInput" type="search" placeholder="Search services, packages, FAQ..." autocomplete="off" aria-label="Search the site"><div class="search-results" id="searchResults" hidden></div></div>
      <div class="user-wrap"><button class="icon-btn user-btn ${u ? 'in' : ''}" data-act="user-toggle" aria-label="Account menu" aria-haspopup="true">${u ? initial : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/></svg>'}</button>
        <div class="user-menu" id="userMenu" hidden>${u ? `<div class="um-head"><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div><a href="#/${u.role === 'admin' ? 'admin' : 'organiser'}">📊 My dashboard</a><a href="#/" data-act="logout">🚪 Log out</a>`
      : `<div class="um-head"><b>Welcome</b><small>Log in to manage your event</small></div><a href="#/login">🔑 Log in</a><a href="#/book">📅 Book an event</a>`}</div></div>
      <a class="btn btn-gold btn-sm book-btn" href="#/book">Book now</a>
      <button class="icon-btn burger" aria-label="Open menu" aria-expanded="false" data-act="burger" type="button"><svg class="ham" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div></div></nav>`;
  onScroll();
}

/* ------------------------- Search ------------------------- */
function searchIndex() {
  const idx = [
    ['Home', 'Memory Vault: memories fade, but ours stay', '#/', 'Page'], ['How it works', 'Five simple steps from booking to delivery', '#/how', 'Page'],
    ['Services', 'Guestbook, video, photography, QR access and more', '#/services', 'Page'], ['Packages & pricing', 'GH₵200 to GH₵900 plans', '#/packages', 'Page'],
    ['FAQ', 'Answers to common questions', '#/faq', 'Page'], ['Contact us', `Call or WhatsApp ${CONTACT.phoneDisplay}`, '#/contact', 'Page'],
    ['Book an event', 'Reserve your memory station', '#/book', 'Page'], ['Log in', 'Organiser and admin dashboards', '#/login', 'Page']
  ];
  SERVICES.forEach((s, i) => idx.push([s[1], s[2], `#/services?s=svc-${i}`, 'Service']));
  PACKAGES.forEach(p => idx.push([p.name + ' package', `${money(p.price)} · ${p.features.join(', ')}`, `#/packages?s=pkg-${p.id}`, 'Package']));
  FAQS.forEach((f, i) => idx.push([f[0], f[1], `#/faq?open=${i}`, 'FAQ']));
  STEPS.forEach((s, i) => idx.push([`Step ${i + 1}: ${s[0]}`, s[3], `#/how?s=step-${i}`, 'How it works']));
  EVENT_TYPES.forEach(e => idx.push([e.name, 'Memory station for this kind of event', `#/book?type=${encodeURIComponent(e.name)}`, 'Event type']));
  ADDONS.forEach(a => idx.push([a, 'Optional add-on, quoted on request', '#/packages?s=addons', 'Add-on']));
  return idx;
}
function runSearch(q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean); if (!terms.length) return [];
  return searchIndex().map(it => { const t = it[0].toLowerCase(), d = it[1].toLowerCase(); let sc = 0;
    for (const w of terms) { if (t.includes(w)) sc += 3; else if (d.includes(w)) sc += 1; else return [it, 0]; } return [it, sc]; })
    .filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
const hl = (txt, q) => { let s = esc(txt); q.split(/\s+/).filter(w => w.length > 1).forEach(w => { s = s.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); }); return s; };
function updateSearchDropdown() {
  const inp = $('#searchInput'), box = $('#searchResults'); if (!inp) return; const q = inp.value.trim();
  if (!q) { box.hidden = true; return; }
  const r = runSearch(q).slice(0, 6);
  box.innerHTML = r.length ? r.map(it => `<a href="${it[2]}" data-act="search-pick"><span class="tag">${it[3]}</span><b>${hl(it[0], q)}</b><small>${esc(it[1]).slice(0, 80)}</small></a>`).join('') + `<a class="all" href="#/search?q=${encodeURIComponent(q)}" data-act="search-pick">See all results for “${esc(q)}” →</a>` : `<div class="none">No results for “${esc(q)}”. Try “video”, “price” or “QR”.</div>`;
  box.hidden = false;
}
document.addEventListener('input', e => { if (e.target.id === 'searchInput') updateSearchDropdown(); });
document.addEventListener('keydown', e => {
  if (e.target.id === 'searchInput' && e.key === 'Enter') { const q = e.target.value.trim(); if (q) { location.hash = '#/search?q=' + encodeURIComponent(q); e.target.blur(); $('#searchResults').hidden = true; } }
  if (e.key === 'Escape') { const r = $('#searchResults'); if (r) r.hidden = true; const m = $('#userMenu'); if (m) m.hidden = true; }
});
document.addEventListener('click', e => {   // close dropdowns on outside click; handle nav toggles
  if (!e.target.closest('.nav-search')) { const r = $('#searchResults'); if (r) r.hidden = true; }
  if (!e.target.closest('.user-wrap')) { const m = $('#userMenu'); if (m) m.hidden = true; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'user-toggle') { const m = $('#userMenu'); m.hidden = !m.hidden; }
  if (a.dataset.act === 'search-toggle') { $('#navSearch').classList.toggle('show'); if ($('#navSearch').classList.contains('show')) $('#searchInput').focus(); }
  if (a.dataset.act === 'search-pick') { $('#searchResults').hidden = true; $('#navSearch').classList.remove('show'); $('#searchInput').value = ''; }
});

/* ------------------------- Footer ------------------------- */
function renderFooter() {
  const cp = curPath(), showCta = !['/book', '/login', '/organiser', '/admin'].includes(cp);
  $('#footer').innerHTML = `${showCta ? `<div class="cta-band"><div class="container reveal"><div><h2>Ready to preserve your next event?</h2><p>Book a memory station today, or chat with us on WhatsApp.</p></div>
    <div class="cta-btns"><a class="btn btn-navy" href="#/book">Book your event</a><a class="btn btn-ghost" href="${waLink()}" target="_blank" rel="noopener">💬 WhatsApp us</a></div></div></div>` : ''}
  <footer class="footer"><div class="container"><div class="f-grid">
    <div class="f-about"><a class="brand" href="#/">${logo('gf')}<span>Memory Vault</span></a><p class="f-slogan">Memories fade, but ours stay.</p>
      <p>We turn every guest into a storyteller by capturing photos, video messages and wishes at your event, then delivering them as a private digital album.</p>
      <div class="f-badges"><span>🔒 Private by default</span><span>📱 No app needed</span></div></div>
    <div><h4>Explore</h4><ul>${NAV.map(([p, t]) => `<li><a href="#${p}">${t}</a></li>`).join('')}<li><a href="#/book">Book now</a></li><li><a href="#/login">Organiser / Admin login</a></li></ul></div>
    <div><h4>Services</h4><ul>${SERVICES.map((s, i) => `<li><a href="#/services?s=svc-${i}">${s[1]}</a></li>`).join('')}</ul></div>
    <div><h4>Get in touch</h4><ul class="f-contact">
      <li><span>📞</span><div><small>Call</small><a href="tel:${CONTACT.phoneTel}">${CONTACT.phoneDisplay}</a></div></li>
      <li><span>💬</span><div><small>WhatsApp</small><a href="${waLink()}" target="_blank" rel="noopener">${CONTACT.phoneDisplay}</a></div></li>
      <li><span>✉️</span><div><small>Email</small><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></div></li>
      <li><span>📍</span><div><small>Based in</small>${CONTACT.location}</div></li></ul></div></div>
    <div class="f-bottom"><span>© ${new Date().getFullYear()} Memory Vault. All rights reserved.</span><span>Made with 💛 in Accra</span><a href="#" data-act="top">↑ Back to top</a></div></div></footer>
  <a class="wa-float" href="${waLink()}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 32 32" width="30" height="30" fill="#fff"><path d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.7 1.9 6.600L3 29l7.100-2.200c1.800 1 3.800 1.500 5.900 1.500 7 0 12.600-5.600 12.600-12.500S23 3 16 3zm0 22.700c-1.900 0-3.700-.5-5.300-1.500l-.4-.2-4.200 1.300 1.400-4-.3-.4c-1.100-1.700-1.700-3.600-1.700-5.600C5.500 9.700 10.200 5.200 16 5.200s10.500 4.500 10.500 10.300S21.800 25.700 16 25.700zm5.800-7.700c-.3-.2-1.900-.9-2.200-1-.3-.1-.5-.2-.7.200-.2.300-.8 1-1 1.200-.2.200-.4.200-.7.100-.3-.2-1.400-.5-2.600-1.600-1-.9-1.600-1.900-1.800-2.200-.2-.3 0-.5.100-.7l.5-.6c.1-.2.200-.3.300-.5.100-.2 0-.4 0-.6l-1-2.300c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.300-1.200 1.200-1.200 2.900s1.200 3.300 1.400 3.500c.2.2 2.400 3.700 5.800 5.100.8.4 1.400.6 1.900.7.8.3 1.500.2 2.100.1.600-.1 1.900-.8 2.200-1.500.3-.8.3-1.400.2-1.500-.1-.2-.3-.3-.6-.4z"/></svg></a>`;
}

/* ------------------------- Page building blocks ------------------------- */
const sparkles = n => `<div class="sparkles">${Array.from({ length: n }, () => `<span style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${(Math.random() * 4).toFixed(1)}s"></span>`).join('')}</div>`;
const pageHero = (kicker, title, sub, crumb, img) => `<header class="page-hero ${img ? 'has-photo' : ''}">${img ? `<div class="ph-bg" style="background-image:url('assets/heroes/${img}.jpg')" role="img" aria-label="Guests laughing together at an event"></div><div class="ph-shade"></div>` : ''}${sparkles(12)}<div class="orb o1"></div><div class="orb o2"></div>
  <div class="container"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>›</span><b>${crumb}</b></nav><span class="kicker">${kicker}</span><h1>${title}</h1><p class="lead">${sub}</p><div class="underline"></div></div></header>`;

const secSteps = (detail) => detail
  ? `<section><div class="container"><div class="timeline">${STEPS.map((s, i) => `<div class="tl-row reveal ${i % 2 ? 'right' : 'left'}" id="step-${i}"><div class="tl-num">${i + 1}</div>
      <div class="tl-card tilt"><div class="tl-ico">${s[1]}</div><h3>${s[0]}</h3><p>${s[3]}</p><ul>${s[4].map(b => `<li>${b}</li>`).join('')}</ul></div></div>`).join('')}</div></div></section>`
  : `<section id="how"><div class="container"><div class="section-head reveal"><span class="kicker">How it works</span><h2>Five simple steps to forever</h2><p class="muted">From booking to a finished album, we handle everything so you can enjoy your day.</p></div>
    <div class="steps">${STEPS.map((s, i) => `<div class="step reveal" style="--d:${i * .15}s"><div class="num">${i + 1}</div><div><h4>${s[0]}</h4><p>${s[2]}</p></div></div>`).join('')}</div>
    <p class="center reveal" style="margin-top:36px"><a class="btn btn-navy" href="#/how">See the full process →</a></p></div></section>`;

const secServices = (all) => `<section class="alt"><div class="container"><div class="section-head reveal"><span class="kicker">Services</span><h2>More than photographs</h2><p class="muted">Guests take part in creating the memories, not just appearing in them.</p></div>
  <div class="grid g3">${(all ? SERVICES : SERVICES).map((s, i) => `<div class="card tilt reveal pop" id="svc-${i}" style="--d:${(i % 3) * .12}s"><div class="ico">${s[0]}</div><h3>${s[1]}</h3><p>${s[2]}</p>
    ${all ? `<ul class="tick">${s[3].map(b => `<li>${b}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>
  ${all ? '' : `<p class="center reveal" style="margin-top:36px"><a class="btn btn-navy" href="#/services">Explore all services →</a></p>`}</div></section>`;

const pkgCards = () => `<div class="grid g4" style="align-items:stretch">${PACKAGES.map((p, i) => `<div class="pkg reveal ${p.id === 'photo' ? 'featured' : ''}" id="pkg-${p.id}" style="--d:${i * .1}s">${p.id === 'photo' ? `<span class="badge">${p.tag}</span>` : ''}
  <h3>${p.name}</h3><div class="price">${money(p.price)}<small> / event</small></div><ul>${p.features.map(f => `<li>${f}</li>`).join('')}</ul>
  <a class="btn ${p.id === 'photo' ? 'btn-gold' : 'btn-navy'}" href="#/book?pkg=${p.id}">Choose ${p.name.split(' ')[0]}</a></div>`).join('')}</div>`;
const addonChips = () => `<div class="addons reveal" id="addons"><span class="muted" style="width:100%;text-align:center">Optional add-ons (quoted on request):</span>${ADDONS.map(a => `<span class="chip">+ ${a}</span>`).join('')}</div>`;
const secPackagesHome = () => `<section id="packages"><div class="container"><div class="section-head reveal"><span class="kicker">Packages</span><h2>Pick the plan that fits your day</h2><p class="muted">Simple package-based pricing in Ghana cedis.</p></div>${pkgCards()}${addonChips()}
  <p class="center reveal" style="margin-top:30px"><a class="btn btn-navy" href="#/packages">Compare packages →</a></p></div></section>`;
const secStats = () => `<section class="dark"><div class="container"><div class="stats">
  <div class="stat reveal"><b data-count="6">0</b><span>Memory services</span></div><div class="stat reveal" style="--d:.1s"><b data-count="4">0</b><span>Flexible packages</span></div>
  <div class="stat reveal" style="--d:.2s"><b data-count="7">0</b><span>Event types served</span></div><div class="stat reveal" style="--d:.3s"><b data-count="100" data-suf="%">0</b><span>Private by default</span></div></div></div></section>`;
const secEtypes = () => `<section class="dark" style="padding-top:0"><div class="container"><div class="section-head reveal"><span class="kicker">Every occasion</span><h2>Made for the moments that matter</h2></div>
  <div class="etypes">${EVENT_TYPES.map((e, i) => `<a class="etype reveal pop" href="#/book?type=${encodeURIComponent(e.name)}" style="--d:${i * .07}s;text-decoration:none;color:inherit"><span>${e.icon}</span><b>${e.name}</b></a>`).join('')}</div></div></section>`;
const secQuotes = () => `<section class="alt"><div class="container"><div class="section-head reveal"><span class="kicker">Kind words</span><h2>What hosts could say</h2></div>
  <div class="grid g3">${QUOTES.map((x, i) => `<div class="quote reveal" style="--d:${i * .12}s"><p>${x[3]}</p><div class="who"><div class="av">${x[0]}</div><div><b>${x[1]}</b><br><small class="muted">${x[2]}</small></div></div></div>`).join('')}</div>
  <p class="sample-note">Sample feedback shown for demonstration. Replace with real customer reviews.</p></div></section>`;

/* ------------------------- Pages ------------------------- */
function viewHome(q) {
  return { html: `
  <header class="hero">${sparkles(14)}<div class="container"><div>
      <span class="eyebrow">✦ Event memory preservation · Accra</span>
      <h1>Memories fade,<br><span class="gold-text">but ours stay.</span></h1>
      <p class="lead">We turn every guest into a storyteller. Photos, video messages and heartfelt wishes, gathered at your event and delivered as one private digital album.</p>
      <div class="cta"><a class="btn btn-gold" href="#/book">Book your event</a><a class="btn btn-ghost" href="#/station/EV-ADWOA">Try the guest station</a></div></div>
    </div>
    <div class="hero-photo"><img src="assets/hero.jpg" alt="Friends laughing and posing together at an outdoor event" width="1200" height="1500" fetchpriority="high">
      <div class="float-card fc1"><span>📷</span><div><b>Scan · Snap · Share</b><small>Every guest, a storyteller</small></div></div>
      <div class="float-card fc2"><span>💛</span><div><b>Wishes saved</b><small>Private album, delivered</small></div></div></div></header>
  
  <div class="marquee" aria-hidden="true"><div class="track">${[...EVENT_TYPES, ...EVENT_TYPES, ...EVENT_TYPES, ...EVENT_TYPES].map(e => `<span>${e.icon} ${e.name}</span>`).join('')}</div></div>
  ${secSteps(false)}${secServices(false)}${secStats()}${secPackagesHome()}${secEtypes()}${secQuotes()}` };
}

function viewHow() {
  return { html: pageHero('How it works', 'From booking to <span class="gold-text">forever</span>', 'Five simple steps. We handle the setup and the editing, you enjoy your event.', 'How it works', 'how') + secSteps(true) +
    `<section class="dark"><div class="container center reveal"><span class="kicker">Guest experience</span><h2>Guests join in with just their phone</h2><p class="muted" style="max-width:560px;margin:0 auto 26px">No app, no account. Scan the QR code at the station and share a photo, a video message or a wish in seconds.</p><a class="btn btn-gold" href="#/station/EV-ADWOA">Try the guest station demo</a></div></section>` };
}

function viewServices() {
  const cols = PACKAGES.map(p => `<th>${p.name.split(' ')[0]}</th>`).join('');
  const svcMatrix = [['Digital Guestbook', [1, 1, 1, 1]], ['Digital Photography', [1, 1, 1, 1]], ['Memory Collection', [1, 1, 1, 1]], ['QR Memory Access', [0, 1, 1, 1]], ['Video Memories', [0, 0, 1, 1]], ['Highlight Videos', [0, 0, 1, 1]]];
  return { html: pageHero('Services', 'Everything you need to <span class="gold-text">keep the moment</span>', 'Six ways guests and hosts capture, organise and relive an event.', 'Services', 'services') + secServices(true) +
    `<section><div class="container"><div class="section-head reveal"><span class="kicker">Included in your package</span><h2>What comes with each plan</h2><p class="muted">Suggested contents, adjusted to your event when you book.</p></div>
    <div class="panel-w table-wrap reveal"><table class="compare"><thead><tr><th>Service</th>${cols}</tr></thead><tbody>${svcMatrix.map(r => `<tr><td>${r[0]}</td>${r[1].map(v => `<td>${v ? '<span class="yes">✓</span>' : '<span class="no">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="center reveal" style="margin-top:30px"><a class="btn btn-gold" href="#/packages">See pricing</a></p></div></section>` };
}

function viewPackages() {
  return { html: pageHero('Packages & pricing', 'Simple pricing, <span class="gold-text">priceless memories</span>', 'Choose a package that fits your event, budget and guest list. Prices are in Ghana cedis.', 'Packages', 'packages') +
    `<section><div class="container">${pkgCards()}${addonChips()}</div></section>
    <section class="alt"><div class="container"><div class="section-head reveal"><span class="kicker">Compare</span><h2>Side by side</h2></div>
    <div class="panel-w table-wrap reveal"><table class="compare"><thead><tr><th>Feature</th>${PACKAGES.map(p => `<th>${p.name}<br><small>${money(p.price)}</small></th>`).join('')}</tr></thead>
    <tbody>${PKG_MATRIX.map(r => `<tr><td>${r[0]}</td>${r[1].map(v => `<td>${v ? '<span class="yes">✓</span>' : '<span class="no">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="note reveal"><b>💡 Good to know:</b> prices may be adjusted for large events, longer working hours, additional equipment and special requests. First-time and repeat customers may enjoy special discounts.</div></div></section>` };
}

function viewFaq(q) {
  return { html: pageHero('FAQ', 'Questions? <span class="gold-text">Answered.</span>', 'Everything you might want to know before booking your memory station.', 'FAQ', 'faq') +
    `<section><div class="container"><div class="faq reveal">${FAQS.map((f, i) => `<details id="faq-${i}"><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div>
    <div class="note reveal" style="max-width:780px;margin:36px auto 0;text-align:center"><b>Still have a question?</b> Chat with us on <a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a> or <a href="#/contact">contact us</a>.</div></div></section>`,
    mount() { if (q.open != null) { const d = document.getElementById('faq-' + q.open); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150); } } } };
}

function viewContact() {
  const card = (ico, t, v, href) => `<a class="ccard reveal pop tilt" href="${href}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><div class="ico">${ico}</div><small>${t}</small><b>${v}</b></a>`;
  return { html: pageHero('Contact', "Let's preserve your <span class=\"gold-text\">next event</span>", 'Call, message or email us. We usually reply the same day.', 'Contact', 'contact') +
    `<section><div class="container"><div class="grid g4">${card('📞', 'Call us', CONTACT.phoneDisplay, 'tel:' + CONTACT.phoneTel)}${card('💬', 'WhatsApp', CONTACT.phoneDisplay, waLink())}${card('✉️', 'Email', CONTACT.email, 'mailto:' + CONTACT.email)}${card('📍', 'Based in', CONTACT.location, '#/book')}</div>
    <div class="form-card reveal" style="margin-top:50px"><h2 style="font-size:2rem">Send us a message</h2><p class="muted">Fill this in and send it on WhatsApp or by email. It opens ready to send.</p>
      <form data-form="contact" novalidate><div class="fgrid"><div><label class="f" for="cn">Your name *</label><input id="cn" type="text" autocomplete="name"></div>
      <div><label class="f" for="ct">Event type</label><select id="ct">${EVENT_TYPES.map(e => `<option>${e.name}</option>`).join('')}</select></div>
      <div class="full"><label class="f" for="cm">Message *</label><textarea id="cm" placeholder="Tell us the date, venue and what you have in mind..."></textarea></div>
      <div class="full row"><button class="btn btn-gold" data-via="wa">💬 Send on WhatsApp</button><button class="btn btn-navy" data-via="mail">✉️ Send by email</button></div></div></form></div></div></section>` };
}

function viewSearch(q) {
  const term = (q.q || '').trim(), res = term ? runSearch(term) : [];
  return { html: pageHero('Search', term ? `Results for “${esc(term)}”` : 'Search Memory Vault', term ? `${res.length} result${res.length === 1 ? '' : 's'} found` : 'Type in the search bar above.', 'Search') +
    `<section><div class="container" style="max-width:820px">${res.length ? res.map((it, i) => `<a class="sr-item reveal" style="--d:${Math.min(i, 8) * .05}s" href="${it[2]}"><span class="tag">${it[3]}</span><h3>${hl(it[0], term)}</h3><p>${hl(it[1], term)}</p></a>`).join('')
      : `<div class="empty"><h3>Nothing found</h3><p>Try words like <a href="#/search?q=video">video</a>, <a href="#/search?q=price">price</a>, <a href="#/search?q=QR">QR</a> or <a href="#/search?q=wedding">wedding</a>.</p></div>`}</div></section>` };
}
