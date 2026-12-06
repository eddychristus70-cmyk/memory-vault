/* Social sign-in settings.
   Leave both empty to use DEMO mode (a simulated account picker, nothing leaves the browser).
   To switch on the real thing:
   - Google: https://console.cloud.google.com/ > APIs & Services > Credentials > OAuth client ID (Web).
             Add your site address under "Authorized JavaScript origins", paste the Client ID below.
   - Facebook: https://developers.facebook.com/ > Create app > Facebook Login. Add your site domain,
             paste the App ID below.
   - Paystack (payments): https://dashboard.paystack.com/ > Settings > API Keys. Paste the PUBLIC key (pk_test_... to try, pk_live_... for real).
   Google/Facebook require the site to be served over https (e.g. GitHub Pages / Netlify). */
window.MV_CONFIG = { googleClientId: '', facebookAppId: '', paystackPublicKey: '' };
