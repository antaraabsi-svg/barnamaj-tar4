/* رفيقك الرقمي — Service Worker
   الاستراتيجية: تُخزَّن كل ملفات البرنامج عند أول زيارة، وتُخدَم من الذاكرة (أسرع وتعمل دون اتصال)
   مع تحديثها في الخلفية كلما توفر اتصال، فتظهر النسخة الجديدة عند الفتح التالي.
   عند نشر تحديث للبرنامج: غيّر رقم VERSION أدناه ليُعاد تخزين كل الملفات. */
const VERSION = 'v9';
const CACHE = 'rafiq-' + VERSION;
const CORE = [
  './', 'index.html', 'guide.html', 'manifest.webmanifest',
  'css/style.css',
  'js/jszip.min.js','js/search-assistant.js','js/data-library.js','js/ui-navigation.js','js/data-persistence.js',
  'js/export-word.js','js/import-export.js','js/stats-dashboard.js','js/autofill-demo.js','js/auto-fit-fields.js','js/exclusions.js','js/export-stats.js','js/app-init.js','js/pwa.js',
  'fonts/fonts.css',
  'fonts/tajawal-arabic-400-normal.woff2','fonts/tajawal-arabic-500-normal.woff2','fonts/tajawal-arabic-700-normal.woff2',
  'fonts/tajawal-arabic-800-normal.woff2','fonts/tajawal-arabic-900-normal.woff2',
  'fonts/tajawal-latin-400-normal.woff2','fonts/tajawal-latin-500-normal.woff2','fonts/tajawal-latin-700-normal.woff2',
  'fonts/tajawal-latin-800-normal.woff2','fonts/tajawal-latin-900-normal.woff2',
  'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('rafiq-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // لا نتدخل في الطلبات الخارجية
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, {ignoreSearch: true});
    const refresh = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(refresh); return cached; }
    const res = await refresh;
    if (res) return res;
    if (req.mode === 'navigate') { const idx = await cache.match('index.html'); if (idx) return idx; }
    return new Response('غير متصل بالإنترنت', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  })());
});
