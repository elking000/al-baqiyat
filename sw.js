const CACHE_NAME = 'baqiyat-v43';
const RUNTIME_CACHE = 'baqiyat-runtime-v12';
const PRECACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/fonts/quran.otf',
  '/quran-lines.json',
  '/pages-meta.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  // (v37) الصوت والفيديو وطلبات الأجزاء (Range) تمر للمتصفح مباشرة دون أي اعتراض —
  // اعتراض الـ Service Worker لها كان يقطّع الإذاعة وتلاوات القراء خاصة في الخلفية
  if (e.request.destination === 'audio' || e.request.destination === 'video' || e.request.headers.has('range')) return;

  // (v37) أي دومين خارجي يمر للمتصفح مباشرة دون اعتراض (مصادر الإذاعة والقراء وبيانات
  // الشيت وApps Script والخطوط وصور الضيوف) — باستثناء صور المصحف المصوّر على
  // raw.githubusercontent.com التي يفيدها الكاش أثناء القراءة فتُدار بالأسفل
  if (url.origin !== self.location.origin && url.hostname !== 'raw.githubusercontent.com') return;

  // مانيفست ديناميكي: التطبيق المثبت من صفحة فقيد يفتح على نفس الصفحة مباشرة (إصلاح آيفون)
  // (نفس مخرجات دالة الخادم /api/manifest — هذه النسخة تخدم الزيارات التي يعمل فيها الـ Service Worker)
  if (url.origin === self.location.origin && (url.pathname === '/manifest.webmanifest' || url.pathname === '/api/manifest')) {
    const mSlug = url.searchParams.get('page') || '';
    const dynManifest = {
      name: mSlug ? 'صدقة جارية' : 'منصة الباقيات',
      short_name: mSlug ? 'صدقة جارية' : 'الباقيات',
      id: mSlug ? ('/p/' + encodeURIComponent(mSlug)) : '/',
      start_url: mSlug ? ('/p/' + encodeURIComponent(mSlug)) : '/',
      scope: '/',
      display: 'standalone',
      background_color: '#f8f9fa',
      theme_color: '#0f4c3a',
      orientation: 'portrait',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    };
    e.respondWith(new Response(JSON.stringify(dynManifest), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } }));
    return;
  }

  // صور المصحف المصوّر (مصحف المدينة): الكاش أولاً وتُحفظ أثناء القراءة
  if (url.hostname === 'raw.githubusercontent.com') {
    e.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(e.request).then((cached) => {
          if (cached) return cached;
          return fetch(e.request).then((res) => {
            if (res && res.status === 200) cache.put(e.request, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // صفحات HTML (التنقلات): الشبكة أولاً — التحديثات تصل فوراً، وتُحفظ نسخة واحدة محدثة
  // بمفتاح '/index.html' مهما كان رابط الصفحة (/p/slug وغيره)؛ وعند انقطاع النت تُرجع النسخة.
  if (e.request.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
        }
        return res;
      }).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // نفس النطاق: الكاش أولاً، وما ليس مخزناً يُجلب من الشبكة ويُحفظ
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }
});
