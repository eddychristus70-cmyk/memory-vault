# Memory Vault: web application

*Memories fade, but ours stay.*  
A responsive web app for a digital-memory event business in Accra: guests add photos, video messages and wishes at a QR-code memory station; organisers approve what is shared; the Memory Vault team manages bookings, events and albums.

## Run it
No build step. Either double-click `index.html`, or (recommended, so camera/video recording works) run a local server:

```
python3 -m http.server 8000      # then open http://localhost:8000
```
To put it online for your presentation, upload the folder to **GitHub Pages**, Netlify or Vercel (HTTPS is required for the phone camera and video recording).

## Demo accounts (Log in page has click-to-fill buttons)
| Role | Email | Password |
|---|---|---|
| Admin | admin@memoryvault.com | admin123 |
| Organiser | ama@example.com | ama123 |
| Organiser | kofi@example.com | kofi123 |

Quick demo path: Landing page → **Book now** → submit → log in as Admin → *Bookings* → **Create event** → open the guest station link/QR on a phone-sized window → submit a wish → log in as the organiser → **Approve** it → open the album.
Seed data: two events (`EV-ADWOA` live, `EV-KWEFU` delivered) with sample photos, wishes and videos; six sample bookings.

## File structure
```
index.html          page shell (splash, nav/footer mount points, scripts)
css/style.css       all styling + animations (colour tokens at the top)
js/data.js          packages, add-ons, seed data, storage layer (DB + Media)
js/app.js           router, all pages, event handling
js/qrcode.min.js    QR generator (qrcodejs, MIT licence)
assets/             logo files + hero.jpg (homepage hero photo)
```

## How each page maps to the business plan
| Page (route) | Business plan section |
|---|---|
| Landing `#/` hero + slogan | 1 Executive Summary, 2 Description (name, slogan) |
| "How it works" (5 steps) | 4 How the Business Will Operate: Booking, Setup, Participation, Processing, Delivery |
| Services cards | 5 Services Offered (6 services) |
| Packages + add-ons | 10 Revenue and Pricing: GH₵200 / 350 / 600 / 900, additional revenue sources |
| Event types + marquee | 6 Target Market |
| Why-us stats, FAQ, testimonials | 7 Competitive Advantage |
| Booking form `#/book` | 4 step 1 (Booking: date, location, guests, package) |
| Guest station `#/station/ID` | 3 Business Idea, 4 step 3 (photo, video message, wish) |
| Album `#/album/ID` + QR | 4 step 5 (Delivery), 5 QR Memory Access |
| Organiser dashboard `#/organiser` | 13 CRM, 2.6 objective 7 (privacy, approval control) |
| Admin panel `#/admin` | 9 Operational plan, 12 Financial potential (revenue summary), 4 step 4 (processing) |

## Important: how data is stored (read before the demo)
This version is **front-end only**. Text data lives in the browser's `localStorage`; photos/videos live in IndexedDB. That means:
- It works fully offline and needs no server, which is ideal for a class demo on **one device**.
- Data is **per browser**. A QR code scanned on a *different phone* opens the page but will not share data with the admin's laptop.
- Demo logins are simulated, not secure.

For a real deployment, replace the `DB` and `Media` objects at the bottom of `js/data.js` with Firebase (Auth + Firestore + Storage) or Supabase equivalents. The rest of the app only calls those two objects, so no other file needs to change.

## Placeholders to replace
- Phone and email in the contact section (`js/app.js`, search `placeholder`).
- The three testimonials are labelled as samples; swap in real reviews.
- Package feature lists are suggested contents; adjust to match your final plan.
- Add-on prices are "quoted on request" because the plan gives none.

## Animations included
Vault-door intro, floating polaroids and orbiting dial, shimmering gold headline, scrolling event-type marquee, scroll-reveal on every section, animated step timeline, count-up numbers, 3D card tilt, button ripples, animated revenue bars, confetti on booking and guest thank-you, animated success tick, heart-beat thank-you. All respect the "reduce motion" setting.


## Login, sign up and Google / Facebook
- The login page has Log in / Sign up tabs, Google and Facebook buttons and a show-password toggle.
- Out of the box the social buttons run in DEMO mode (a labelled pop-up where you type a name and email; nothing is sent to Google or Facebook).
- To make them real, put your keys in `js/config.js` (`googleClientId`, `facebookAppId`) and serve the site over https. Steps are in that file.
- Accounts are still stored in this browser only (see the storage note above); a real backend is needed for accounts shared across devices.

## Organiser dashboard (after login)
Logging in as an organiser (or signing up) goes straight to a personal dashboard: greeting + event countdown, a "Needs your attention" list (pending approvals, album status, pending bookings), live stats, latest guest messages with one-tap Approve/Hide, the memory gallery, QR codes, a wishlist (add-on ideas + your own items, tick off, send to Memory Vault on WhatsApp) and "My bookings". Wishlists are saved per account in the browser.

## Payments (50% deposit, mobile money + card)
- After booking, customers can pay a 50% deposit (mobile money or card) or pay later. The balance is paid from their dashboard. Receipts can be printed or saved as PDF. The admin Bookings tab shows a Payment column and Overview shows "Payments received".
- It runs as a DEMO checkout by default (nothing is charged, card details are never stored). Test card: 4242 4242 4242 4242, any future expiry, any CVV.
- For real payments: create a Paystack account, paste the public key into `js/config.js` (`paystackPublicKey`). A small backend (or checking the Paystack dashboard) is still needed to verify payments on a live business.

## Booking <-> dashboard link
Bookings made while logged in are saved to that account (the booking form pre-fills name and email). Bookings made as a guest show up in a dashboard when the account email matches, or by typing the booking reference (e.g. MV-ABC123) in "My bookings".
