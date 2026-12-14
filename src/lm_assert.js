// 学习者模型断言：提取数学大冒险全部 <script> 拼接后 stub DOM/localStorage 跑纯函数测试
// 用法：node src/lm_assert.js
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "小学数学大冒险.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 2) { console.error("✗ 期望 2 个 script 块（引擎+注入组件），实际 " + scripts.length); process.exit(1); }

function stubEl() {
  const el = {
    textContent: "", innerHTML: "", value: "", title: "",
    style: { setProperty() {}, background: "", display: "" },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dataset: {}, children: [],
    appendChild(c) { this.children.push(c); },
    addEventListener() {}, removeEventListener() {},
    querySelector() { return null; }, querySelectorAll() { return []; },
    animate() { return { cancel() {} }; }, scrollIntoView() {}, set() {}, remove() {},
    offsetLeft: 0, offsetTop: 0, offsetWidth: 100, offsetHeight: 40, ready: false,
  };
  return el;
}
const els = {};
global.document = {
  getElementById: id => (els[id] || (els[id] = stubEl())),
  createElement: () => stubEl(),
  querySelector: () => null, querySelectorAll: () => [],
  addEventListener() {}, body: stubEl(), head: stubEl(),
};
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
};
global.window = {};
global.HTMLElement = class {};
global.Image = class Image { set src(v) {} };
const ctx2d = new Proxy({}, { get: (t, p) => {
  if (p === "measureText") return () => ({ width: 10 });
  if (p === "canvas") return { width: 300, height: 150 };
  return () => ctx2d; // 任意方法调用返回自身，链式安全
} });
global.document.createElement = tag => { const el = stubEl(); if (tag === "canvas") el.getContext = () => ctx2d; return el; };
const reg = new Map();
global.customElements = { get: k => reg.get(k), define: (k, c) => reg.set(k, c) };
global.MutationObserver = class { observe() {} disconnect() {} };

global.module = {}; // new Function 作用域链只到全局，导出钩子挂在 global.module 上
new Function(scripts.join("\n;\n"))();
const M = global.module.exports;
if (!M || !M.LM) { console.error("✗ 导出钩子缺失"); process.exit(1); }
const { LM, weakAdd, bossBag, bookState, mergeBooks, load, getState, LEVELS, BOOKS } = M;

let pass = 0, fail = 0;
function eq(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log(`  ✗ ${name}：期望 ${JSON.stringify(want)}，实际 ${JSON.stringify(got)}`); }
}
function ok(name, cond) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name); }
}

console.log("— LM 基础");
const d = LM.today();
ok("today 是正整数", Number.isInteger(d) && d > 20000);
const w0 = LM.mk("g2.mul1", "3×4=?", d);
eq("mk 形状", [w0.w, w0.step, w0.due], [0, 0, d + 1]);
const legacy = LM.norm({ k: "g2.div1", q: "8÷2=?" }, d);
eq("norm 旧条目补字段归零", [legacy.w, legacy.step, legacy.due], [0, 0, d + 1]);

console.log("— settle：隔天连赢 2 场毕业");
const w1 = LM.mk("g2.mul1", "3×4=?", d - 1); // 昨天该来的
eq("未到期偷跑不记", LM.settle(LM.mk("g2.mul1", "x", d + 5), d), "early");
eq("第 1 场赢→+3 天", (() => { const r = LM.settle(w1, d); return [r, w1.w, w1.due - d]; })(), ["win", 1, 3]);
eq("第 2 场赢→毕业", (() => { const r = LM.settle(w1, d + 3); return [r, w1.w]; })(), ["grad", 1]);
const w2 = LM.mk("g2.div1", "8÷2=?", d - 1);
LM.settle(w2, d); LM.fail(w2, d + 3); // 赢一场后输掉
eq("输一场归零明天再来", [w2.w, w2.step, w2.due - (d + 3)], [0, 0, 1]);

console.log("— weakAdd：去重与上限");
const bs = { weak: [] };
weakAdd(bs, "g2.mul1", "3×4=?", d);
weakAdd(bs, "g2.mul1", "3×4=?", d); // 同题重错：归零重练不重复占位
eq("同题去重", bs.weak.length, 1);
eq("重错重置回明天", bs.weak[0].due, d + 1);
for (let i = 0; i < 20; i++) weakAdd(bs, "g2.mul" + i, "题" + i, d);
eq("上限 12 挤最老", bs.weak.length, 12);
ok("挤掉的是最老的", bs.weak[bs.weak.length - 1].k === "g2.mul19" && bs.weak[0].k !== "g2.mul0");

console.log("— mergeBooks：k+q 并集、进度取高、旧形状归一");
const dst = { books: { g2: { stars: { "g2.mul1": 2 }, weak: [{ k: "g2.mul1", q: "3×4=?", w: 1, step: 1, due: d + 3 }], skipped: {} } } };
const src = { books: { g2: { stars: { "g2.mul1": 1, "g2.div1": 3 }, weak: [
  { k: "g2.mul1", q: "3×4=?", w: 0, step: 0, due: d + 1 },       // 进度低：不该覆盖 dst
  { k: "g2.mul1", q: "5×6=?", w: 0, step: 0, due: d + 1 },       // 同关不同题：应新增
  { k: "g2.rem1", q: "旧档残留" },                                 // 旧形状：归一后新增
], skipped: {} } } };
mergeBooks(dst, src);
const g2w = dst.books.g2.weak;
eq("并集 3 条", g2w.length, 3);
ok("进度取高保留", g2w[0].w === 1 && g2w[0].due === d + 3);
ok("旧形状归一", typeof g2w[2].due === "number" && g2w[2].w === 0);
mergeBooks(dst, src);
eq("重复合并不翻倍", dst.books.g2.weak.length, 3);
eq("星星取大", dst.books.g2.stars["g2.div1"], 3);

console.log("— load()：旧档落库归一化");
store["aitutor_v2"] = JSON.stringify({ lastBook: "g2", books: { g2: { stars: {}, weak: [{ k: "g2.mul1", q: "旧条目" }], skipped: {} } } });
const loaded = load();
eq("load 后补 due", typeof loaded.books.g2.weak[0].due, "number");
eq("lastBook 保留", loaded.lastBook, "g2");

console.log("— dueN / better");
const bs3 = { weak: [LM.mk("a", "1", d - 2), LM.mk("b", "2", d - 2), LM.mk("c", "3", d)] }; // 前两条 due=d-1 已到期，第三条明晚
eq("到期计数", LM.dueN(bs3, d), 2);
eq("better 留高进度", LM.better({ w: 0 }, { w: 1 }).w, 1);

console.log("— bossBag：大阅兵加权");
const bk = "g2";
const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
const dueK = keys[0], sleepK = keys[1];
const bag = bossBag(bk, [
  { k: dueK, q: "x", w: 1, step: 1, due: d },        // 到期：权重 4
  { k: sleepK, q: "y", w: 0, step: 0, due: d + 30 }, // 未到期：权重 2
  { k: bk + ".boss", q: "z", w: 0, step: 0, due: d }, // boss 键：不进袋
  { k: "g9.nothere", q: "w", w: 0, step: 0, due: d }, // 幽灵关：不进袋
], d);
eq("袋长=基础+加权", bag.length, keys.length + 3 + 1);
ok("每关至少 1 个名额", keys.every(k => bag.includes(k)));
eq("到期关 4 个名额", bag.filter(k => k === dueK).length, 4);
eq("睡觉关 2 个名额", bag.filter(k => k === sleepK).length, 2);
const bag0 = bossBag(bk, [], d);
eq("无错题退化为均匀", bag0.length, keys.length);

console.log("— 书本结构互引（防手改残缺）");
let structOk = true;
for (const [b, B] of Object.entries(BOOKS)) {
  for (const t of B.trails) for (const k of t.levels) {
    const L = LEVELS[k];
    if (!L || L.trail !== t.key) { structOk = false; console.error("  ✗ 关卡回指断裂: " + k); }
  }
}
ok("全部关卡 trail 回指成立", structOk);

console.log(`\n结果：${pass} 过 / ${fail} 挂`);
process.exit(fail ? 1 : 0);
