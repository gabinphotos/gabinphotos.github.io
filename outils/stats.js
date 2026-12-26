// Mesure d'audience anonyme, sans cookie (GBK Audience).
'use strict';
(() => {
const COLLECTE = "https://gbk-audience.gabinphotos.workers.dev/c";
const HOTES = ["www.gabinphotos.fr", "gabinphotos.fr"];
const q = new URLSearchParams(location.search);
const lire = () => { try { return localStorage.getItem('sans-stats') === '1'; } catch { return false; } };
const regler = non => { try { non ? localStorage.setItem('sans-stats', '1') : localStorage.removeItem('sans-stats'); } catch {} };
if (q.get('stats') === 'off') regler(true);
if (q.get('stats') === 'on') regler(false);

// Bouton « Ne pas me compter » des mentions légales
const bouton = document.getElementById('sans-stats');
if (bouton) {
  const en = document.documentElement.lang === 'en';
  const libelle = () => { bouton.textContent = lire() ? (en ? 'You are not counted on this device. Count me again' : 'Vous n\u2019êtes pas compté sur cet appareil. Me compter de nouveau') : (en ? 'Do not count me on this device' : 'Ne pas me compter sur cet appareil'); };
  bouton.addEventListener('click', () => { regler(!lire()); libelle(); });
  libelle();
}

if (lire() || navigator.webdriver || navigator.globalPrivacyControl || !HOTES.includes(location.hostname)) return;

const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const envoyer = o => {
  if (lire()) return;
  const corps = JSON.stringify(o);
  if (!(navigator.sendBeacon && navigator.sendBeacon(COLLECTE, corps))) fetch(COLLECTE, { method: 'POST', body: corps, keepalive: true, mode: 'no-cors' }).catch(() => {});
};

let ref = '';
try { const u = new URL(document.referrer); if (!HOTES.includes(u.hostname)) ref = u.hostname; } catch {}
envoyer({ t: 'v', id, p: location.pathname, r: ref, c: q.get('s') || q.get('utm_campaign') || '', l: navigator.language || '', m: navigator.maxTouchPoints || 0 });

// Retire le code du lien suivi de la barre d'adresse, pour qu'il ne soit pas repartagé
if (q.has('s') || q.has('stats')) {
  q.delete('s');
  q.delete('stats');
  const reste = q.toString();
  history.replaceState(history.state, '', location.pathname + (reste ? '?' + reste : '') + location.hash);
}

// Temps réellement passé sur la page et profondeur de lecture
let total = 0, depuis = document.hidden ? null : performance.now(), bas = 0;
const mesurer = () => { bas = Math.max(bas, Math.min(100, Math.round((scrollY + innerHeight) / Math.max(1, document.documentElement.scrollHeight) * 100))); };
const clore = () => {
  if (depuis !== null) { total += performance.now() - depuis; depuis = null; }
  mesurer();
  envoyer({ t: 'f', id, d: Math.round(total / 1000), s: bas });
};
addEventListener('scroll', mesurer, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) clore(); else depuis = performance.now(); });
addEventListener('pagehide', clore);

const action = (n, d) => envoyer({ t: 'a', n, d: d || '', p: location.pathname });
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href], button');
  if (!a) return;
  const h = a.getAttribute('href') || '';
  const projet = () => { const s = document.getElementById('f-type'); return s ? s.value : ''; };
  if (h.startsWith('https://wa.me/')) action('whatsapp', a.id === 'viaW' ? projet() : '');
  else if (h.startsWith('mailto:')) action('email', a.id === 'viaM' ? projet() : '');
  else if (h.includes('instagram.com')) action('instagram');
  else if (h.includes('linkedin.com')) action('linkedin');
  else if (a.id === 'copy') action('copy', projet());
  else if (a.hasAttribute('data-contact')) action('contact_open', a.getAttribute('data-contact'));
}, true);

// Photo affichée en plein écran (signalée par site.js)
document.addEventListener('photo-vue', e => action('photo', e.detail));
})();
