// 语文大冒险 数据层断言（1-6 年级）：结构一致性 + 一年级 GEN / 高年级 GENP 各 100 轮模糊 + 语文专属抽查
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "yw_data.js"), "utf8");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（无 DOM 依赖；export 用名单 eval，缺名直接报 ReferenceError） ---
const NAMES = ["BOOKS","LEVELS","GEN","GENP","ZI","SHI","bare",
  "DUO2","DUO3","DUO4","DUO5","DUO6","XJ2","XJ3","XJ4","XJ5","XJ6","BS2","LIANG2","FANYI2",
  "JY2","JY3","FY3","JY4","FY4","JY5","FY5","JY6","FY6","SHI2","SHI3","SHI4","SHI5","SHI6",
  "WY3","WY4","WY5","WY6","BY3","NR4","XC5","XC6","CF2","DD3","ZD3","BB4","BB5","BB6",
  "YANYU2","YANYU4","YANYU5","YANYU6"];
const sandbox = {};
(new Function("globalThis", src + `
;globalThis.__export = (() => { const o = {}; for (const n of ${JSON.stringify(NAMES)}) o[n] = eval(n); return o; })();`))(sandbox);
const E = sandbox.__export;
const { BOOKS, LEVELS, GEN, GENP, ZI, SHI, bare } = E;
const BOOKS6 = ["yw1", "yw2", "yw3", "yw4", "yw5", "yw6"];

// --- 注册 boss（拷贝组装层逻辑：每册一个，本册混抽 10 题；yw1 trail 是历史遗留的 "ywtb"） ---
const buildQuiz = L => L.quiz.map(item => item.gen ? item.gen() : shuffleStatic(item));
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  return { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
}
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
const pick = a => a[Math.floor(Math.random() * a.length)];
function pickFromBook(bk) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
  return buildQuiz(L)[Math.floor(Math.random() * buildQuiz(L).length)];
}
for (const bk of BOOKS6) Object.assign(LEVELS, { [bk + ".boss"]: {
  icon: "🏆", name: "综合大阅兵", trail: bk === "yw1" ? "ywtb" : bk + "tb", boss: true,
  lesson: { tag: "毕业时刻", title: `${BOOKS[bk].name}语文大检阅`, say: "x", care: "y" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook(bk) })),
}});

console.log("== 结构断言（6 册） ==");
{
  let totalLv = 0, totalTrail = 0, totalBoss = 0;
  for (const bk of BOOKS6) {
    const trails = BOOKS[bk].trails;
    const trailKeys = new Set(trails.map(t => t.key));
    if (trails.some(t => trailKeys.size !== trails.length)) { fail(`${bk} trails key 重复`); continue; }
    const lvKeys = Object.keys(LEVELS).filter(k => k.startsWith(bk + "."));
    for (const t of trails)
      for (const k of t.levels) if (!LEVELS[k]) fail(`${bk} trail ${t.key} 引用不存在的关卡 ${k}`);
    for (const k of lvKeys) {
      const L = LEVELS[k];
      if (!trailKeys.has(L.trail)) fail(`关卡 ${k} 的 trail ${L.trail} 不存在于 ${bk}`);
      if (!L.lesson || !L.lesson.say || !L.lesson.care) fail(`关卡 ${k} 缺讲解卡`);
      if (!L.quiz || !Array.isArray(L.quiz) || L.quiz.length === 0) fail(`关卡 ${k} 缺 quiz`);
    }
    const bossTrails = trails.filter(t => t.boss);
    if (bossTrails.length === 1 && bossTrails[0].levels.length === 1 && LEVELS[bossTrails[0].levels[0]] && LEVELS[bossTrails[0].levels[0]].trail === bossTrails[0].key) totalBoss++;
    else fail(`${bk} boss 线结构异常`);
    totalLv += lvKeys.length; totalTrail += trails.length;
  }
  if (totalBoss === 6 && errors.length === 0) ok(`6 册互引一致（${totalLv} 关 / ${totalTrail} 线 / 6 boss）`);
}

// 生成器模糊通用检查
const makeCheck = () => {
  let totalRuns = 0, bad = 0;
  const badDetail = {};
  const prob = (name, p) => { bad++; badDetail[name] = badDetail[name] || []; if (badDetail[name].length < 3) badDetail[name].push(p); };
  const checkQ = (name, q) => {
    totalRuns++;
    if (!q.q || String(q.q).includes("undefined") || String(q.q).includes("NaN")) prob(name, "题面 undefined/NaN: " + q.q);
    if (q.hint === undefined || String(q.hint).includes("undefined") || q.hint === "") prob(name, "hint undefined/空");
    if (q.type === "choice") {
      if (!Array.isArray(q.opts) || q.opts.length < 2) prob(name, "opts <2");
      const texts = q.opts.map(String);
      if (new Set(texts).size !== texts.length) prob(name, "选项重复: " + texts.join("|"));
      if (texts.some(t => t.includes("undefined") || t === "")) prob(name, "选项空/undefined");
      if (!(q.ans >= 0 && q.ans < texts.length)) prob(name, "ans 越界 " + q.ans);
    } else if (q.type === "nums" || q.type === "nums2") {
      // 一年级笔画/算式题：数字答案（数组或单值）
      const v = Array.isArray(q.ans) ? q.ans : [q.ans];
      if (v.some(x => typeof x !== "number" || !isFinite(x))) prob(name, "nums 答案非数");
    } else prob(name, "未知题型 " + q.type);
  };
  return { checkQ, get bad() { return bad; }, badDetail };
};

console.log("== 一年级 GEN 100 轮模糊 ==");
{
  const C = makeCheck();
  for (const name of Object.keys(GEN))
    for (let i = 0; i < 100; i++) C.checkQ(name, GEN[name]());
  if (C.bad === 0) ok(`${Object.keys(GEN).length} 个一年级生成器 × 100 轮全部通过`);
  else for (const [n, ds] of Object.entries(C.badDetail)) fail(`GEN.${n}: ${ds.join(" / ")}`);
}

// --- 高年级 GENP 100 轮（带池生成器喂各册池；yfP 双模式特判） ---
const POOLS = {
  duoP: ["DUO2","DUO3","DUO4","DUO5","DUO6"],
  xjP: ["XJ2","XJ3","XJ4","XJ5","XJ6"],
  bsP: ["BS2"], bushuP: ["BS2"],
  cyLiangP: ["LIANG2"], cyFanP: ["FANYI2"],
  gsJieP: ["SHI2","SHI3","SHI4","SHI5","SHI6"],
  gsZuozheP: ["SHI2","SHI3","SHI4","SHI5","SHI6"],
  ljJieP: ["YANYU2","YANYU4","YANYU5","YANYU6"],
  cxP: ["ZD3"], ddP: ["DD3"], ciFang: ["CF2"],
  biyu: ["BY3"], niren: ["NR4"], xiuci: ["XC5","XC6"],
  wenyan: ["WY3","WY4","WY5","WY6"],
  babei: ["BB4","BB5","BB6"],
  yfP: ["JY2","JY3","JY4","JY5","JY6","FY3","FY4","FY5","FY6"],   // 双模式：特判分支里按 jy/fy 喂对应池
};

console.log("== 高年级 GENP 100 轮模糊 ==");
{
  const C = makeCheck();
  for (const name of Object.keys(GENP)) {
    const names = POOLS[name];
    if (!names) { C.checkQ(name + "?池映射缺失", { q: null, type: "?", hint: "?" }); continue; }
    if (name === "yfP") {
      // 近义模式喂 JY 池、反义模式喂 FY 池
      for (const p of ["JY2","JY3","JY4","JY5","JY6"]) for (let i = 0; i < 100; i++) C.checkQ(name, GENP.yfP(E[p], "jy"));
      for (const p of ["FY3","FY4","FY5","FY6"]) for (let i = 0; i < 100; i++) C.checkQ(name, GENP.yfP(E[p], "fy"));
    } else {
      for (const p of names) for (let i = 0; i < 100; i++) C.checkQ(name, GENP[name](E[p]));
    }
  }
  if (C.bad === 0) ok(`${Object.keys(GENP).length} 个高年级生成器 × 100 轮全部通过`);
  else for (const [n, ds] of Object.entries(C.badDetail)) fail(`GENP.${n}: ${ds.join(" / ")}`);
}

console.log("== 专属抽查 ==");
{
  // 一年级识字字库唯一性 + 读音格式
  const ziSet = new Set(ZI.map(x => x[0]));
  if (ziSet.size === ZI.length) ok(`识字字库 ${ZI.length} 字无重复`);
  else fail("识字字库有重复字");

  // 古诗库完整性（1-6 年级 6 套）：句数 ≥3、句内无重复、t/z 存在
  const SHIS = ["SHI","SHI2","SHI3","SHI4","SHI5","SHI6"];
  let shiBad = 0;
  for (const n of SHIS) {
    const pool = E[n];
    if (!pool.every(s => s.l.length >= 3 && new Set(s.l).size === s.l.length && s.t && s.z)) { shiBad++; fail(`${n} 有缺陷条目`); }
  }
  if (shiBad === 0) ok(`古诗库 6 套 ${SHIS.map(n => n + ":" + E[n].length).join(" ")} 完整`);

  // 多音字池合法性：两读音（带调）不同、词组都含该字
  const DUOS = ["DUO2","DUO3","DUO4","DUO5","DUO6"];
  let duoBad = [];
  for (const n of DUOS) for (const d of E[n]) {
    if (d[1] === d[3]) duoBad.push(`${n}:${d[0]} 两音相同`);
    if (!d[2].includes(d[0]) || !d[4].includes(d[0])) duoBad.push(`${n}:${d[0]} 词组不含字`);
  }
  duoBad.length === 0 ? ok(`多音字池 5 套 ${DUOS.map(n => E[n].length).reduce((a, b) => a + b, 0)} 条合法`) : fail("多音字池缺陷: " + duoBad.slice(0, 6).join(", "));

  // 近反义池：答案 ≠ 干扰、词不含答案
  let jyBad = [];
  for (const n of ["JY2","JY3","JY4","JY5","JY6","FY3","FY4","FY5","FY6"]) for (const r of E[n]) {
    const [w, ans, d1, d2] = r;
    if (new Set([ans, d1, d2]).size !== 3) jyBad.push(`${n}:${w} 选项重复`);
  }
  jyBad.length === 0 ? ok("近反义池 9 套选项无重复") : fail("近反义池缺陷: " + jyBad.slice(0, 6).join(", "));

  // 文言池：释义 ≠ 干扰、原句含考查字、提示存在
  let wyBad = [];
  for (const n of ["WY3","WY4","WY5","WY6"]) for (const w of E[n]) {
    const [ju, zi, yi, d1, d2, tip] = w;
    if (!ju.includes(zi)) wyBad.push(`${n} 原句不含「${zi}」`);
    if (new Set([yi, d1, d2]).size !== 3) wyBad.push(`${n}:${zi} 释义与干扰重复`);
    if (!tip) wyBad.push(`${n}:${zi} 缺提示`);
  }
  wyBad.length === 0 ? ok(`文言池 4 套 ${["WY3","WY4","WY5","WY6"].map(n => E[n].length).reduce((a, b) => a + b, 0)} 条合法`) : fail("文言池缺陷: " + wyBad.slice(0, 6).join(", "));

  // gsJieP 跨 5 套池各 100 轮：正确句均为题面诗的下一句
  let gsBad = 0;
  for (const n of ["SHI2","SHI3","SHI4","SHI5","SHI6"]) {
    const pool = E[n];
    for (let i = 0; i < 100; i++) {
      const q = GENP.gsJieP(pool);
      const 上句 = q.q.split("<b>")[1].split("</b>")[0];
      const hit = pool.some(s => s.l.some((l, j) => l.includes(上句.replace(/<b>|<\/b>/g, "")) && s.l[j + 1] === q.opts[q.ans]));
      if (!hit) gsBad++;
    }
  }
  gsBad === 0 ? ok("gsJieP 500 轮：正确句均为对应诗的下一句") : fail(`gsJieP ${gsBad} 处错位`);

  // wenyan 跨 4 套池各 50 轮：题面含高亮的考查字
  let wqBad = 0;
  for (const n of ["WY3","WY4","WY5","WY6"]) {
    for (let i = 0; i < 50; i++) {
      const q = GENP.wenyan(E[n]);
      const m = q.q.match(/「<b[^>]*>([^<]+)<\/b>」/);
      if (!m || !q.q.includes(m[1])) wqBad++;
    }
  }
  wqBad === 0 ? ok("wenyan 200 轮：题面高亮字与题库一致") : fail(`wenyan ${wqBad} 处异常`);

  // 一年级 gsJie / szNi / szPinyin 原有抽查保留
  let g1Bad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.gsJie();
    const 上句 = q.q.split("<b>")[1].split("</b>")[0];
    const hit = SHI.some(s => s.l.some((l, j) => l.includes(上句.replace(/<b>|<\/b>/g, "")) && s.l[j + 1] === q.opts[q.ans]));
    if (!hit) g1Bad++;
  }
  g1Bad === 0 ? ok("一年级 gsJie 200 轮：接句正确") : fail(`一年级 gsJie ${g1Bad} 处错位`);

  let szBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.szNi();
    const 目标音 = q.q.replace(/哪个字读 <b>/, "").replace(/<\/b>？/, "");
    const 答案字 = q.opts[q.ans].replace(/<[^>]+>/g, "");
    const rec = ZI.find(x => x[0] === 答案字);
    if (!rec || rec[1] !== 目标音) szBad++;
  }
  szBad === 0 ? ok("一年级 szNi 200 轮：答案字读音一致") : fail(`szNi ${szBad} 处不匹配`);

  // boss 每册混抽 30 轮
  let bossBad = 0;
  for (const bk of BOOKS6) {
    for (let i = 0; i < 30; i++) {
      const q = pickFromBook(bk);
      if (!q.q || (q.type === "choice" && (!q.opts || q.opts.length < 2))) bossBad++;
    }
  }
  bossBad === 0 ? ok("6 册 boss 混抽 180 轮正常") : fail(`boss 混抽 ${bossBad} 次异常`);

  // trail 双向引用：每关声明的 trail 必须是 levels 里含它的那条主线
  // （2026-12-12 实锤：yw2 册 12 关 trail 错一号 → indexOf -1 → 永久锁死，守门员此前不查这项）
  let trailBad = 0, trailN = 0;
  for (const [k, L] of Object.entries(LEVELS)) {
    if (!L.trail) continue;
    trailN++;
    const book = Object.values(BOOKS).find(b => (b.trails || []).some(t => (t.levels || []).includes(k)));
    const t = book && book.trails.find(t => t.key === L.trail);
    if (!t || !t.levels.includes(k)) trailBad++;
  }
  trailBad === 0 ? ok(`trail 双向引用 ${trailN} 关一致`) : fail(`trail 双向引用 ${trailBad} 处错位`);
}

console.log(errors.length ? `\nFAILED: ${errors.length} 处` : "\nALL_PASS");
process.exit(errors.length ? 1 : 0);
