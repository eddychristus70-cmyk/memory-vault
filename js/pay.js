/* Payments: 50% deposit now, balance later. Mobile money + card.
   Runs as a DEMO checkout (no money moves) unless window.MV_CONFIG.paystackPublicKey is set in js/config.js. */
const DEPOSIT_RATE = 0.5;
const NETWORKS = ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'];

function migratePay() { // give older demo bookings a payment history once
  let ch = false;
  DB.data().bookings.forEach(b => {
    if (b.payments) return; b.payments = []; ch = true;
    const t = pkgById(b.package).price, tag = String(b.id).slice(-6);
    if (b.status === 'Completed') b.payments.push({ id: 'PAY-' + tag, amount: t, method: 'Mobile money · MTN MoMo', ref: 'DEMO-' + tag, at: b.createdAt + 864e5, kind: 'full' });
    else if (b.status === 'Confirmed') b.payments.push({ id: 'PAY-' + tag, amount: Math.round(t * DEPOSIT_RATE), method: 'Mobile money · MTN MoMo', ref: 'DEMO-' + tag, at: b.createdAt + 864e5, kind: 'deposit' });
  });
  if (ch) DB.save();
}
function payInfo(b) {
  const total = pkgById(b.package).price, paid = (b.payments || []).reduce((a, p) => a + p.amount, 0), deposit = Math.round(total * DEPOSIT_RATE), balance = Math.max(0, total - paid);
  return { total, paid, deposit, balance, status: balance === 0 ? 'Paid' : paid > 0 ? 'Deposit paid' : 'Unpaid', next: paid > 0 ? balance : Math.min(deposit, balance) };
}
const payBadge = b => { const s = payInfo(b).status; return `<span class="status s-pay-${s.split(' ')[0]}">${s}</span>`; };
const payButtons = b => { const i = payInfo(b); return `<div class="pay-actions">${i.next ? `<button class="btn btn-gold btn-sm" data-act="pay" data-id="${b.id}">${i.paid ? 'Pay balance' : 'Pay deposit'} ${money(i.next)}</button>` : ''}${(b.payments || []).length ? `<button class="btn btn-ghost btn-sm" data-act="receipt" data-id="${b.id}">🧾 Receipt</button>` : ''}</div>`; };
function payBoxInner(b) {
  const i = payInfo(b);
  if (!i.paid) return `<b>🔒 Secure your date</b><p class="muted">Pay a 50% deposit of <b>${money(i.deposit)}</b> now with mobile money or card. Or pay later and we'll confirm by phone.</p><button class="btn btn-gold" data-act="pay" data-id="${b.id}">Pay deposit ${money(i.deposit)}</button>`;
  return `<b>✅ ${i.balance ? 'Deposit received' : 'Payment complete'}: ${money(i.paid)}</b><p class="muted">${i.balance ? `Balance of ${money(i.balance)} is due before your event.` : 'Thank you! Nothing more to pay.'}</p><button class="btn btn-ghost btn-sm" data-act="receipt" data-id="${b.id}">🧾 View receipt</button>`;
}

const closePay = () => document.getElementById('payModal')?.remove();
const luhnOk = n => { let s = 0, d = false; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i]; if (d) { x *= 2; if (x > 9) x -= 9; } s += x; d = !d; } return s % 10 === 0; };

function openPay(id, onDone) {
  migratePay();
  const b = DB.data().bookings.find(x => x.id === id); if (!b) return;
  const i = payInfo(b); if (!i.next) return toast('This booking is already fully paid');
  const kind = i.paid ? 'balance' : 'deposit', amt = i.next, key = (window.MV_CONFIG || {}).paystackPublicKey;
  closePay();
  const m = document.createElement('div'); m.id = 'payModal'; m.className = 'pay-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  const head = `<div class="pm-head"><div><small>${kind === 'deposit' ? 'Deposit · 50%' : 'Balance'} · ${esc(b.id)}</small><b>${money(amt)}</b><small>${pkgById(b.package).name} · total ${money(i.total)}</small></div><button class="pm-x" data-x aria-label="Close">×</button></div>`;
  const body = key ? `<div class="pm-pane on"><p class="muted">You'll pay securely through Paystack with mobile money or card.</p><button class="btn btn-gold" id="pf-real" style="width:100%">Pay ${money(amt)}</button></div>`
    : `<div class="pm-tabs"><button class="on" data-t="momo">📱 Mobile money</button><button data-t="card">💳 Card</button></div>
    <form class="pm-pane on" id="pf-momo" novalidate><label class="f" for="pm_net">Network</label><select id="pm_net">${NETWORKS.map(n => `<option>${n}</option>`).join('')}</select><div style="height:10px"></div>
      <label class="f" for="pm_ph">Mobile money number</label><input id="pm_ph" type="tel" inputmode="tel" autocomplete="tel" value="${esc(b.phone)}" placeholder="024 000 0000"><div class="err" id="pm_e1" style="display:none"></div>
      <p class="pm-note">You'll get a prompt on this phone. Enter your PIN to approve.</p><button class="btn btn-gold" style="width:100%">Pay ${money(amt)}</button></form>
    <form class="pm-pane" id="pf-card" novalidate><label class="f" for="pc_n">Card number</label><input id="pc_n" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="23"><div style="height:10px"></div>
      <div class="pm-row"><div><label class="f" for="pc_e">Expiry</label><input id="pc_e" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5"></div><div><label class="f" for="pc_c">CVV</label><input id="pc_c" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" type="password"></div></div>
      <div style="height:10px"></div><label class="f" for="pc_h">Name on card</label><input id="pc_h" autocomplete="cc-name" value="${esc(b.name)}"><div class="err" id="pm_e2" style="display:none"></div><div style="height:12px"></div><button class="btn btn-gold" style="width:100%">Pay ${money(amt)}</button></form>
    <p class="pm-note demo">🧪 Demo mode: no real money is charged and card details are never saved. Test card: 4242 4242 4242 4242, any future date, any CVV.</p>`;
  m.innerHTML = `<div class="pm-box">${head}<div class="pm-body">${body}</div></div>`; document.body.appendChild(m);
  const box = m.querySelector('.pm-box'), bodyEl = m.querySelector('.pm-body');
  const finish = (method, ref) => {
    b.payments = b.payments || []; const p = { id: 'PAY-' + Math.random().toString(36).slice(2, 8).toUpperCase(), amount: amt, method, ref, at: Date.now(), kind }; b.payments.push(p); DB.save();
    bodyEl.innerHTML = `<div class="center"><svg class="check-anim" viewBox="0 0 96 96" fill="none" stroke="#1FA6A0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="48" r="44"/><path d="M28 50l14 14 27-30"/></svg><h3 style="margin:8px 0 4px">Payment received</h3><p class="muted">${money(amt)} paid by ${esc(method)}<br>Reference <b>${esc(ref)}</b></p>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn btn-navy" data-r>🧾 Receipt</button><button class="btn btn-gold" data-d>Done</button></div></div>`;
    confetti();
    bodyEl.querySelector('[data-r]').onclick = () => { closePay(); openReceipt(b.id); if (onDone) onDone(); else refresh(); };
    bodyEl.querySelector('[data-d]').onclick = () => { closePay(); if (onDone) onDone(); else refresh(); };
  };
  const processing = (msg, ms, then) => { bodyEl.innerHTML = `<div class="center pm-wait"><div class="spin"></div><h3>${msg[0]}</h3><p class="muted">${msg[1]}</p></div>`; setTimeout(then, ms); };
  m.onclick = e => { if (e.target === m || e.target.hasAttribute('data-x')) closePay(); };
  m.querySelectorAll('.pm-tabs button').forEach(t => t.onclick = () => { m.querySelectorAll('.pm-tabs button').forEach(x => x.classList.toggle('on', x === t)); m.querySelectorAll('.pm-pane').forEach(p => p.classList.toggle('on', p.id === 'pf-' + t.dataset.t)); });
  const err = (id, t) => { const e = $('#' + id); e.textContent = t; e.style.display = t ? 'block' : 'none'; return !!t; };
  const fm = $('#pf-momo'); if (fm) fm.onsubmit = e => { e.preventDefault(); const ph = $('#pm_ph').value.replace(/[\s-]/g, ''), net = $('#pm_net').value;
    if (err('pm_e1', /^(\+?233|0)\d{9}$/.test(ph) ? '' : 'Enter a valid Ghana mobile number')) return;
    processing(['Check your phone', `Approve the ${esc(net)} prompt for ${money(amt)} by entering your PIN…`], 3200, () => finish('Mobile money · ' + net, 'MV-' + Math.random().toString(36).slice(2, 10).toUpperCase())); };
  const fc = $('#pf-card'); if (fc) { $('#pc_n').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); };
    $('#pc_e').oninput = e => { let v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); e.target.value = v; };
    fc.onsubmit = e => { e.preventDefault(); const n = $('#pc_n').value.replace(/\s/g, ''), ex = $('#pc_e').value, cv = $('#pc_c').value, [mm, yy] = ex.split('/').map(Number), now = new Date();
      const bad = !luhnOk(n) || n.length < 13 ? 'Check the card number' : !/^(0[1-9]|1[0-2])\/\d{2}$/.test(ex) || (2000 + yy) * 12 + mm < now.getFullYear() * 12 + now.getMonth() + 1 ? 'Enter a valid expiry date' : !/^\d{3,4}$/.test(cv) ? 'Enter the 3 or 4 digit CVV' : !$('#pc_h').value.trim() ? 'Enter the name on the card' : '';
      if (err('pm_e2', bad)) return; const last4 = n.slice(-4), brand = n[0] === '4' ? 'Visa' : /^5[1-5]/.test(n) ? 'Mastercard' : 'Card';
      processing(['Processing payment', 'Please wait, do not close this window…'], 2200, () => finish(`${brand} •••• ${last4}`, 'MV-' + Math.random().toString(36).slice(2, 10).toUpperCase())); }; }
  const real = $('#pf-real'); if (real) real.onclick = async () => { try {
    await loadScript('https://js.paystack.co/v1/inline.js'); const ref = 'MV' + Date.now();
    PaystackPop.setup({ key, email: b.email, amount: amt * 100, currency: 'GHS', ref, channels: ['mobile_money', 'card'], metadata: { booking: b.id },
      callback: r => finish('Paystack (mobile money / card)', r.reference), onClose: () => {} }).openIframe();
  } catch (x) { toast('Could not load the payment window. Check your connection.'); } };
  setTimeout(() => (m.querySelector('input,select') || box).focus && (m.querySelector('input,select') || box).focus(), 80);
}

function openReceipt(id) {
  const b = DB.data().bookings.find(x => x.id === id); if (!b) return; const i = payInfo(b), p = pkgById(b.package);
  document.getElementById('rcptModal')?.remove();
  const m = document.createElement('div'); m.id = 'rcptModal'; m.className = 'pay-modal rcpt-modal';
  m.innerHTML = `<div class="pm-box rcpt"><button class="pm-x no-print" data-x aria-label="Close">×</button>
    <div class="rc-top"><div style="width:44px">${logo('gr')}</div><div><b>Memory Vault</b><small>Accra, Ghana · 0257 012 599</small></div><span class="status s-pay-${i.status.split(' ')[0]}">${i.status}</span></div>
    <h3>Payment receipt</h3><dl class="rc-dl"><dt>Booking</dt><dd>${esc(b.id)}</dd><dt>Customer</dt><dd>${esc(b.name)}</dd><dt>Event</dt><dd>${esc(b.eventType)} · ${fmtDate(b.date)}</dd><dt>Package</dt><dd>${p.name}</dd></dl>
    <table class="rc-t"><thead><tr><th>Date</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead><tbody>${(b.payments || []).map(x => `<tr><td>${fmtDate(x.at)}</td><td>${esc(x.method)}<br><small>${x.kind === 'deposit' ? '50% deposit' : x.kind === 'balance' ? 'Balance' : 'Full payment'}</small></td><td><small>${esc(x.ref)}</small></td><td><b>${money(x.amount)}</b></td></tr>`).join('') || '<tr><td colspan="4">No payments yet</td></tr>'}</tbody></table>
    <div class="rc-sum"><span>Package total</span><b>${money(i.total)}</b><span>Paid</span><b>${money(i.paid)}</b><span>Balance due</span><b>${money(i.balance)}</b></div>
    <p class="pm-note">Thank you for choosing Memory Vault. ${(b.payments || []).some(x => String(x.ref).startsWith('DEMO') || String(x.ref).startsWith('MV-')) ? '(Demo receipt, not a real transaction.)' : ''}</p>
    <div class="row no-print" style="justify-content:center"><button class="btn btn-navy btn-sm" data-p>🖨 Print / save as PDF</button><button class="btn btn-ghost btn-sm" data-x>Close</button></div></div>`;
  document.body.appendChild(m);
  m.onclick = e => { if (e.target === m || e.target.hasAttribute('data-x')) m.remove(); if (e.target.hasAttribute('data-p')) window.print(); };
}
