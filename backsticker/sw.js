const KEY = "back-1.4.0-102f9e413a", FILES = ["app.css?v=742d629873","fonts/BlackHanSans-Regular.woff2","fonts/Gaegu-Bold.woff2","fonts/Jua-Regular.woff2","fonts/fonts.css","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","js/app.js?v=e546dec2e9","js/art.js?v=9e56d23726","js/bao.js?v=5c788d0957","js/desk.js?v=f4d05e4f38","js/device.js?v=1f26b6b758","js/engine.js?v=e053f34cb9","js/ink.js?v=6484203aca","js/meme.js?v=9c9ea99717","js/native.js?v=4e52505de2","js/net.js?v=1316e2d205","js/parody.js?v=bab4342b70","js/photo.js?v=7bdd148251","js/scenes.js?v=de6368129c","js/shop.js?v=79526cfef0","js/sound.js?v=1becbb0539","js/stickers.js?v=b925368e02","js/store.js?v=e9cfe75dbc","js/ui.js?v=853e9e5705","js/view.js?v=3db4bd2537","js/wild.js?v=f467ef3e15","js/wreck.js?v=3a30b8b656","licenses.html","manifest.webmanifest","paper.css","privacy.html","pwa.js?v=21fb7d7c91","style.css?v=f5d97357da","support.html","terms.html"];
const sum = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
// 꼬리표와 내용이 맞는 파일만 받는다
const get = async f => { const v = f.split('?v=')[1]; for (const cache of /\.html$/.test(f) ? ['reload'] : ['default', 'reload']) { const r = await fetch(f, { cache }); if (r.ok && (!v || (await sum(r.clone())).startsWith(v))) return r; } throw new Error('not yet: ' + f); };
// 첫 페이지와 파일이 전부 이 버전일 때만 갈아탄다. 하나라도 아니면 쓰던 버전을 그대로 쓰고, 다음에 켤 때 다시
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEY), page = await fetch('./', { cache: 'reload' }); if (!page.ok || !(await page.clone().text()).includes(KEY)) throw new Error('not yet: page');
  await Promise.all([c.put('./', page.clone()), c.put('index.html', page), ...FILES.map(async f => c.put(f, await get(f)))]); await self.skipWaiting();
})()));
// 바로 앞 버전은 남겨 둔다. 갈아타는 순간에 열리던 페이지가 제 파일을 끝까지 받게
self.addEventListener('activate', e => e.waitUntil((async () => { const old = (await caches.keys()).filter(n => n.startsWith('back-') && n !== KEY); await Promise.all(old.slice(0, -1).map(n => caches.delete(n))); await self.clients.claim(); })()));
const find = async r => { const c = await caches.open(KEY), o = { ignoreVary: true }; return await c.match(r, o) || await caches.match(r, o) || c.match(r, { ...o, ignoreSearch: true }); };
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(find(e.request).then(r => r || fetch(e.request))); });
