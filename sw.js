// 学习大冒险 Service Worker — SWR（stale-while-revalidate）
// 背景：站点 worker 对 HTML 发长缓存（2026-12-14 起 max-age=86400），但 302 换 __wv 键意味着
// 部署换代后首访仍全量拉 280-770KB。本 SW 把作品 scope 内的同源 GET 变成「缓存命中 0 网络秒开，
// 后台滚动更新」——五科页 + 门厅装过一次即离线可玩。
// 缓存键统一去掉 __wv/v= 版本参数：无戳/有戳/换代后的请求共享一个键，内容靠 SWR 后台 fetch 自愈，
// 所以本文件无需版本戳、永不重装、缓存名恒定。
const CACHE = "sa-v1";
const PAGES = [
  "小学数学大冒险.html",
  "英语大冒险.html",
  "小学语文大冒险.html",
  "科学大冒险.html",
  "道法大冒险.html",
];
const strip = (u) => {
  const x = new URL(u);
  x.searchParams.delete("__wv");
  x.searchParams.delete("v");
  return x.pathname + x.search;
};

self.addEventListener("install", (e) => {
  // 门厅存双键：目录 URL 解析为 "/"，而导航请求是 /index.html — 两个键都指同一内容
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all([c.add("./"), c.add("./index.html")]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      await caches
        .keys()
        .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))));
      await self.clients.claim();
      // 惰性预热五科（挂 activate 的 waitUntil，不阻塞页面；失败静默——用户访问哪页缓存哪页）
      const c = await caches.open(CACHE);
      await Promise.all(
        PAGES.map(async (p) => {
          try {
            const r = await fetch(p);
            if (r && r.ok) await c.put(strip(r.url), r.clone());
          } catch (err) {}
        })
      );
    })()
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const key = strip(req.url);
  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(key).then((hit) => {
        const net = fetch(req).then((r) => {
          if (r && r.ok && r.type === "basic") c.put(key, r.clone()).catch(() => {});
          return r;
        });
        e.waitUntil(net.catch(() => {})); // 保活后台更新（respondWith 返回后 SW 不被杀）
        return hit || net;
      })
    )
  );
});
