// SW 探针：注册/预热/秒开/离线 四段验证（headless，借 cat-chores 的 playwright）
import { createRequire } from "module";
const require = createRequire("/Users/baoxiehao/Workspace/Creation/cat-chores/package.json");
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:8941";
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log("  ✓", name); } else { fail++; console.log("  ✗", name); } };

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();

// —— 1. 门厅注册 ——
await page.goto(BASE + "/index.html", { waitUntil: "load" });
await page.waitForTimeout(1500);
const reg = await page.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration();
  return r ? { scope: r.scope, active: !!r.active } : null;
});
ok(reg && reg.active, `SW 注册且激活（scope=${reg && reg.scope}）`);

// —— 2. 五科预热入缓存 ——
await page.waitForFunction(async () => {
  const c = await caches.open("sa-v1");
  const ks = await c.keys();
  return ks.length >= 6;
}, null, { timeout: 20000 }).catch(() => {});
const cached = await page.evaluate(async (base) => {
  const c = await caches.open("sa-v1");
  return (await c.keys()).map((r) => decodeURIComponent(r.url.replace(base + "/", ""))).sort();
}, BASE);
ok(cached.length >= 6, `预热条目 ${cached.length} 个（门厅+五科）`);
ok(cached.some((u) => u.includes("小学数学大冒险")), "数学入缓存");
ok(cached.every((u) => !u.includes("__wv=")), "缓存键无 __wv 版本参数（归一生效）");

// —— 3. 二次导航走缓存（transferSize=0 或极小）——
await page.goto(BASE + "/" + encodeURIComponent("小学数学大冒险.html"), { waitUntil: "load" });
await page.waitForTimeout(800);
const nav = await page.evaluate(() => {
  const n = performance.getEntriesByType("navigation").pop();
  return { transferSize: n ? n.transferSize : -1, title: document.title };
});
ok(nav.title.includes("数学"), `数学页正常渲染（title=${nav.title}）`);
ok(nav.transferSize === 0 || nav.transferSize < 2000, `二次导航 0 网络加载（transferSize=${nav.transferSize}B）`);

// —— 4. 离线可玩 ——
await ctx.setOffline(true);
await page.goto(BASE + "/" + encodeURIComponent("科学大冒险.html"), { waitUntil: "load" }).catch(() => {});
await page.waitForTimeout(1200);
const offTitle = await page.evaluate(() => document.title).catch(() => "");
ok(offTitle.includes("科学"), `离线打开科学大冒险（title=${offTitle}）`);
await ctx.setOffline(false);

// —— 5. 门厅离线也能开 ——
await ctx.setOffline(true);
await page.goto(BASE + "/index.html", { waitUntil: "load" }).catch(() => {});
await page.waitForTimeout(800);
const offHall = await page.evaluate(() => document.title).catch(() => "");
ok(offHall.length > 0, `离线打开门厅（title=${offHall}）`);
await ctx.setOffline(false);

await browser.close();
console.log(`\n结果：${pass} 过 / ${fail} 挂`);
process.exit(fail ? 1 : 0);
